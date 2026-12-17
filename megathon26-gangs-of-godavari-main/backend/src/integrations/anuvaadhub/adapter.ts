import { AppError } from "../../utils/errors.js";
import { loadAnuvaadHubConfig, type AnuvaadHubConfigResult } from "./config.js";
import { recordAnuvaadHubRequest } from "./model-status.js";

const REQUEST_TIMEOUT_MS = 45_000;
const MAX_TTS_AUDIO_BYTES = 10 * 1024 * 1024;
const TTS_AUDIO_HOST = "tto-asset.s3.ap-south-1.amazonaws.com";

type Language = "en" | "hi" | "te";
type TranslationPair = "en-hi" | "hi-en" | "en-te" | "te-en";
type Task = "asr" | "mt" | "tts" | "ocr";
type Fetcher = typeof fetch;
type ProviderResult = { data: Record<string, unknown>; upstreamStatus: number };

async function trackModelRequest<T>(task: Task, model: string, operation: () => Promise<T>): Promise<T> {
  try {
    const result = await operation();
    recordAnuvaadHubRequest(task, model, "succeeded");
    return result;
  } catch (error) {
    recordAnuvaadHubRequest(task, model, "failed");
    throw error;
  }
}

function endpointFor(
  configuration: AnuvaadHubConfigResult,
  task: Task,
  model: string,
) {
  const config = configuration.config;
  const endpoint = !config ? undefined : task === "asr"
    ? config.asr[model as "en" | "hi" | "te"]
    : task === "mt"
      ? config.mt[model as TranslationPair]
      : task === "tts"
        ? config.tts[model as Language]
        : (config.ocr[model as Language] ?? (configuration.configured.ocr.includes("default") ? config.ocr.default : undefined));
  const isConfigured = configuration.configured[task].includes(model) || (task === "ocr" && configuration.configured.ocr.includes("default"));
  if (!endpoint || !isConfigured) {
    throw new AppError("MISSING_INTEGRATION_CONFIG", `AnuvaadHub ${task.toUpperCase()} model '${model}' is not configured`, 503, false, {
      category: "configuration_error",
    });
  }
  if (typeof endpoint.url !== "string" || typeof endpoint.token !== "string") {
    throw new AppError("MISSING_INTEGRATION_CONFIG", `AnuvaadHub ${task.toUpperCase()} model '${model}' is not configured`, 503, false, {
      category: "configuration_error",
    });
  }
  return { url: endpoint.url, token: endpoint.token };
}

function externalError(message: string, statusCode = 502, code: "EXTERNAL_PROVIDER_ERROR" | "RATE_LIMIT_EXCEEDED" = "EXTERNAL_PROVIDER_ERROR", details?: unknown) {
  return new AppError(code, message, statusCode, statusCode === 429, details);
}

function diagnosticError(
  code: "ANUVAADHUB_NETWORK_ERROR" | "ANUVAADHUB_UPSTREAM_ERROR" | "ANUVAADHUB_INVALID_JSON" | "ANUVAADHUB_INVALID_RESPONSE",
  category: string,
  message: string,
  upstreamStatus?: number,
) {
  return new AppError(code, message, 502, false, {
    category,
    ...(upstreamStatus === undefined ? {} : { upstreamStatus }),
  });
}

async function callProvider(
  task: Task,
  model: string,
  url: string,
  token: string,
  fetcher: Fetcher,
  init: Omit<RequestInit, "signal">,
): Promise<ProviderResult> {
  try {
    let response: Response | undefined;
    let lastNetworkError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        response = await fetcher(url, { ...init, headers: { ...init.headers, "access-token": token }, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
        lastNetworkError = null;
        break;
      } catch (error) {
        lastNetworkError = error;
        const name = error instanceof Error ? error.name : "";
        if (name === "TimeoutError" || name === "AbortError") {
          throw new AppError("REQUEST_TIMEOUT", "AnuvaadHub request timed out", 504, true);
        }
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 800));
        }
      }
    }
    if (lastNetworkError || !response) {
      throw diagnosticError("ANUVAADHUB_NETWORK_ERROR", "network_failure", "Could not reach AnuvaadHub");
    }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw diagnosticError("ANUVAADHUB_UPSTREAM_ERROR", "upstream_http_error", "AnuvaadHub rejected the model access token", response.status);
    }
    if (response.status === 429) {
      throw new AppError("RATE_LIMIT_EXCEEDED", "AnuvaadHub rate limit was reached", 429, true, {
        category: "upstream_http_error",
        upstreamStatus: response.status,
      });
    }
    throw diagnosticError("ANUVAADHUB_UPSTREAM_ERROR", "upstream_http_error", "AnuvaadHub returned an unsuccessful response", response.status);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw diagnosticError("ANUVAADHUB_INVALID_JSON", "invalid_json", "AnuvaadHub returned invalid JSON", response.status);
  }
  if (!payload || typeof payload !== "object") throw diagnosticError("ANUVAADHUB_INVALID_RESPONSE", "unexpected_response_format", "AnuvaadHub returned an unexpected response format", response.status);
  const envelope = payload as Record<string, unknown>;
  if (envelope.status !== "success" || !envelope.data || typeof envelope.data !== "object") {
    throw diagnosticError("ANUVAADHUB_INVALID_RESPONSE", "unexpected_response_format", "AnuvaadHub returned an unexpected response format", response.status);
  }
  recordAnuvaadHubRequest(task, model, "succeeded");
  return { data: envelope.data as Record<string, unknown>, upstreamStatus: response.status };
  } catch (error) {
    recordAnuvaadHubRequest(task, model, "failed");
    throw error;
  }
}

function requiredString(data: Record<string, unknown>, field: string, upstreamStatus?: number): string {
  const value = data[field];
  if (typeof value !== "string" || !value.trim()) throw diagnosticError("ANUVAADHUB_INVALID_RESPONSE", "unexpected_response_format", "AnuvaadHub response is missing a required field", upstreamStatus);
  return value;
}

async function readAudioLimited(response: Response): Promise<Buffer> {
  const length = Number(response.headers.get("content-length"));
  if (Number.isFinite(length) && length > MAX_TTS_AUDIO_BYTES) {
    throw externalError("Generated audio is larger than the supported response limit");
  }
  const reader = response.body?.getReader();
  if (!reader) throw externalError("AnuvaadHub returned no audio data");
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_TTS_AUDIO_BYTES) {
        await reader.cancel();
        throw externalError("Generated audio is larger than the supported response limit");
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw externalError("Could not read the generated audio");
  }
  return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)), total);
}

function countWords(text: string): number {
  return text.trim().split(/\s+/u).filter(Boolean).length;
}

function modelForTranslation(source: Language, target: Language): TranslationPair {
  const pair = `${source}-${target}`;
  if (pair === "en-hi" || pair === "hi-en" || pair === "en-te" || pair === "te-en") return pair;
  throw new AppError("INVALID_REQUEST", "This AnuvaadHub language pair is not configured for translation", 400);
}

function wavDurationSeconds(audio: Buffer): number | null {
  if (audio.length < 44 || audio.toString("ascii", 0, 4) !== "RIFF" || audio.toString("ascii", 8, 12) !== "WAVE") return null;
  let byteRate = 0;
  let dataBytes = 0;
  for (let offset = 12; offset + 8 <= audio.length;) {
    const id = audio.toString("ascii", offset, offset + 4);
    const size = audio.readUInt32LE(offset + 4);
    const dataOffset = offset + 8;
    if (dataOffset + size > audio.length) return null;
    if (id === "fmt " && size >= 16) byteRate = audio.readUInt32LE(dataOffset + 8);
    if (id === "data") dataBytes = size;
    offset = dataOffset + size + (size % 2);
  }
  return byteRate > 0 && dataBytes > 0 ? dataBytes / byteRate : null;
}

export function createAnuvaadHubAdapter(
  configuration: AnuvaadHubConfigResult = loadAnuvaadHubConfig(),
  fetcher: Fetcher = fetch,
) {
  return {
    async transcribe(audio: Buffer, language: Language, filename: string) {
      if (!audio.length || audio.length >= 5 * 1024 * 1024) {
        throw new AppError("INVALID_SPEECH_INPUT", "WAV audio must be smaller than 5 MB", 400);
      }
      if (!filename.toLowerCase().endsWith(".wav") || wavDurationSeconds(audio) === null) {
        throw new AppError("INVALID_SPEECH_INPUT", "A valid WAV audio file is required", 400);
      }
      const duration = wavDurationSeconds(audio)!;
      if (duration > 20) throw new AppError("INVALID_SPEECH_INPUT", "WAV audio must be about 20 seconds or shorter", 400);

      const endpoint = endpointFor(configuration, "asr", language);
      return trackModelRequest("asr", language, async () => {
        const body = new FormData();
        body.append("audio_file", new Blob([Uint8Array.from(audio)], { type: "audio/wav" }), filename);
        const { data, upstreamStatus } = await callProvider("asr", language, endpoint.url, endpoint.token, fetcher, { method: "POST", body });
        return { text: requiredString(data, "recognized_text", upstreamStatus), language };
      });
    },

    async translate(text: string, source: Language, target: Language) {
      const model = modelForTranslation(source, target);
      if (!text.trim() || countWords(text) > 50) {
        throw new AppError("INVALID_REQUEST", "Translation text must contain 1 to 50 words", 400);
      }
      const endpoint = endpointFor(configuration, "mt", model);
      return trackModelRequest("mt", model, async () => {
        const { data, upstreamStatus } = await callProvider("mt", model, endpoint.url, endpoint.token, fetcher, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ input_text: text }),
        });
        return { translatedText: requiredString(data, "output_text", upstreamStatus), sourceLanguage: source, targetLanguage: target };
      });
    },

    async synthesize(text: string, language: Language, gender: "male" | "female") {
      if (!text.trim() || countWords(text) > 30 || !/^[\p{L}\p{M}\p{N}\s]+$/u.test(text)) {
        throw new AppError("INVALID_REQUEST", "TTS text must be at most 30 words and contain only letters, numbers, and spaces", 400);
      }
      const endpoint = endpointFor(configuration, "tts", language);
      return trackModelRequest("tts", language, async () => {
        const { data, upstreamStatus } = await callProvider("tts", language, endpoint.url, endpoint.token, fetcher, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text, gender }),
        });
        const audioUrl = requiredString(data, "s3_url", upstreamStatus);
        let parsedUrl: URL;
        try {
          parsedUrl = new URL(audioUrl);
        } catch {
          throw externalError("AnuvaadHub returned an invalid audio URL");
        }
        if (parsedUrl.protocol !== "https:" || parsedUrl.username || parsedUrl.password || parsedUrl.hostname !== TTS_AUDIO_HOST || !parsedUrl.pathname.startsWith("/tts_output/")) {
          throw externalError("AnuvaadHub returned an audio URL from an untrusted host");
        }

        let audioResponse: Response | undefined;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const res = await fetcher(parsedUrl, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
            if (res.ok && !(res.status >= 300 && res.status < 400)) {
              audioResponse = res;
              break;
            }
          } catch (error) {
            const name = error instanceof Error ? error.name : "";
            if (name === "TimeoutError" || name === "AbortError") throw new AppError("REQUEST_TIMEOUT", "AnuvaadHub audio download timed out", 504, true);
          }
          if (attempt < 2) await new Promise((r) => setTimeout(r, 600));
        }
        if (!audioResponse) {
          throw externalError("Could not download the generated audio");
        }
        const upstreamContentType = audioResponse.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ?? "";
        const isWavPath = parsedUrl.pathname.toLowerCase().endsWith(".wav");
        const isDocumentedWav = isWavPath
          && (!upstreamContentType || upstreamContentType === "application/octet-stream" || upstreamContentType === "binary/octet-stream" || upstreamContentType === "audio/wav" || upstreamContentType === "audio/x-wav" || upstreamContentType === "audio/wave");
        const audio = await readAudioLimited(audioResponse);
        const hasWavSignature = audio.length >= 12 && audio.toString("ascii", 0, 4) === "RIFF" && audio.toString("ascii", 8, 12) === "WAVE";
        const contentType = isDocumentedWav ? "audio/wav" : "";
        if (!contentType || !hasWavSignature || audio.length > MAX_TTS_AUDIO_BYTES) {
          throw externalError("AnuvaadHub returned invalid audio data", 502, "EXTERNAL_PROVIDER_ERROR", {
            category: "invalid_audio_response",
            wavFileExtension: isWavPath,
            supportedContentType: isDocumentedWav,
            wavSignatureValid: hasWavSignature,
            contentType: upstreamContentType || null,
            audioBytes: audio.length,
          });
        }
        return { audioBase64: audio.toString("base64"), contentType, language };
      });
    },

    async recognizeImage(image: Buffer, mimeType: "image/jpeg" | "image/png", filename: string, language: Language) {
      if (!image.length || image.length >= 5 * 1024 * 1024) {
        throw new AppError("INVALID_REQUEST", "OCR image must be smaller than 5 MB", 400);
      }
      const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      const isPng = image.subarray(0, 8).equals(pngSignature);
      const isJpeg = image.length >= 3 && image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff;
      if ((mimeType === "image/png" && !isPng) || (mimeType === "image/jpeg" && !isJpeg)) {
        throw new AppError("INVALID_REQUEST", "OCR image contents do not match the uploaded image type", 400);
      }
      const endpoint = endpointFor(configuration, "ocr", language);
      return trackModelRequest("ocr", language, async () => {
        const body = new FormData();
        body.append("file", new Blob([Uint8Array.from(image)], { type: mimeType }), filename);
        const { data, upstreamStatus } = await callProvider("ocr", language, endpoint.url, endpoint.token, fetcher, { method: "POST", body });
        return { extractedText: requiredString(data, "decoded_text", upstreamStatus) };
      });
    },
  };
}

export const anuvaadHubAdapter = createAnuvaadHubAdapter();
