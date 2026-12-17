import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { api, type SupportedLanguage, type SupportedTranslationPair } from "../api/client";
import { WavRecorder } from "../utils/wavRecorder";
import { SAMPLE_TRANSLATIONS, SAMPLE_TTS, generateSyntheticWavBlob } from "../utils/sampleData";

export type ToolTab = "mt" | "asr" | "tts" | "ocr";

export default function Tools() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get("tab") as ToolTab) || "mt";
  const [activeTab, setActiveTab] = useState<ToolTab>(
    ["mt", "asr", "tts", "ocr"].includes(initialTab) ? initialTab : "mt"
  );

  // Sync tab with URL search parameter
  const switchTab = (tab: ToolTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  // Health state
  const [healthStatus, setHealthStatus] = useState<any>(null);

  useEffect(() => {
    api.healthIntegrations()
      .then((data) => setHealthStatus(data))
      .catch(() => {});
  }, []);

  // -------------------------------------------------------------
  // Machine Translation (MT) State
  // -------------------------------------------------------------
  const [mtSource, setMtSource] = useState<SupportedLanguage>("en");
  const [mtTarget, setMtTarget] = useState<SupportedLanguage>("te");
  const [mtInput, setMtInput] = useState("");
  const [mtResult, setMtResult] = useState<string | null>(null);
  const [mtLoading, setMtLoading] = useState(false);
  const [mtError, setMtError] = useState<string | null>(null);
  const [mtCopied, setMtCopied] = useState(false);

  const mtPairs: Record<SupportedTranslationPair, { label: string; source: SupportedLanguage; target: SupportedLanguage }> = {
    "en-te": { label: "English → Telugu", source: "en", target: "te" },
    "te-en": { label: "Telugu → English", source: "te", target: "en" },
    "en-hi": { label: "English → Hindi", source: "en", target: "hi" },
    "hi-en": { label: "Hindi → English", source: "hi", target: "en" },
  };

  const handlePairChange = (pairKey: SupportedTranslationPair) => {
    const pair = mtPairs[pairKey];
    if (pair) {
      setMtSource(pair.source);
      setMtTarget(pair.target);
    }
  };

  const currentPairKey = `${mtSource}-${mtTarget}` as SupportedTranslationPair;
  const isPairValid = ["en-hi", "hi-en", "en-te", "te-en"].includes(currentPairKey);

  const mtWordCount = mtInput.trim() ? mtInput.trim().split(/\s+/).length : 0;
  const isMtWordCountExceeded = mtWordCount > 50;

  const handleTranslate = async () => {
    if (!mtInput.trim()) return;
    if (isMtWordCountExceeded) {
      setMtError("Text exceeds the 50-word limit. Please shorten your input.");
      return;
    }
    if (!isPairValid) {
      setMtError("Selected language pair is not configured. Supported pairs: English ↔ Hindi and English ↔ Telugu.");
      return;
    }

    setMtLoading(true);
    setMtError(null);
    setMtResult(null);

    try {
      const res = await api.translate({
        text: mtInput.trim(),
        sourceLanguage: mtSource,
        targetLanguage: mtTarget,
      });
      setMtResult(res.translatedText);
    } catch (err: any) {
      setMtError(err.message || "Translation failed. Please check the backend connection.");
    } finally {
      setMtLoading(false);
    }
  };

  const copyToClipboard = (text: string, setCopied: (v: boolean) => void) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // -------------------------------------------------------------
  // Speech Recognition (ASR) State
  // -------------------------------------------------------------
  const [asrLang, setAsrLang] = useState<SupportedLanguage>("en");
  const [asrFile, setAsrFile] = useState<File | Blob | null>(null);
  const [asrFileName, setAsrFileName] = useState<string>("");
  const [asrResult, setAsrResult] = useState<string | null>(null);
  const [asrLoading, setAsrLoading] = useState(false);
  const [asrError, setAsrError] = useState<string | null>(null);
  const [asrCopied, setAsrCopied] = useState(false);

  // Microphone recording
  const [isRecording, setIsRecording] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const recorderRef = useRef<WavRecorder | null>(null);
  const recordTimerRef = useRef<number | null>(null);

  const startRecording = async () => {
    try {
      setAsrError(null);
      const recorder = new WavRecorder();
      recorderRef.current = recorder;
      await recorder.start();
      setIsRecording(true);
      setRecordDuration(0);

      recordTimerRef.current = window.setInterval(() => {
        setRecordDuration((prev) => {
          if (prev >= 19) {
            stopRecording();
            return 20;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err: any) {
      setAsrError(err.message || "Microphone access denied. You can upload a WAV file instead.");
    }
  };

  const stopRecording = async () => {
    if (!recorderRef.current || !isRecording) return;
    try {
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      const { blob, durationSeconds } = await recorderRef.current.stop();
      setIsRecording(false);
      recorderRef.current = null;
      setAsrFile(blob);
      setAsrFileName(`mic-recording-${Math.round(durationSeconds)}s.wav`);
    } catch (err: any) {
      setAsrError(err.message || "Could not finalize recording.");
      setIsRecording(false);
    }
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".wav")) {
      setAsrError("Only WAV audio files (.wav) are supported by AnuvaadHub ASR.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAsrError("Audio file exceeds the 5 MB size limit.");
      return;
    }

    setAsrError(null);
    setAsrFile(file);
    setAsrFileName(file.name);
  };

  const handleTranscribe = async () => {
    if (!asrFile) {
      setAsrError("Please record or select a WAV audio file first.");
      return;
    }

    setAsrLoading(true);
    setAsrError(null);
    setAsrResult(null);

    try {
      const res = await api.transcribe(asrFile, asrLang, asrFileName || "audio.wav");
      setAsrResult(res.text);
    } catch (err: any) {
      setAsrError(err.message || "ASR transcription failed.");
    } finally {
      setAsrLoading(false);
    }
  };

  const loadSyntheticAudio = () => {
    const blob = generateSyntheticWavBlob(2, 440);
    setAsrFile(blob);
    setAsrFileName("demo-synthetic-tone.wav");
    setAsrError(null);
  };

  // -------------------------------------------------------------
  // Text to Speech (TTS) State
  // -------------------------------------------------------------
  const [ttsLang, setTtsLang] = useState<SupportedLanguage>("en");
  const [ttsGender, setTtsGender] = useState<"female" | "male">("female");
  const [ttsInput, setTtsInput] = useState("");
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);

  const ttsWordCount = ttsInput.trim() ? ttsInput.trim().split(/\s+/).length : 0;
  const isTtsWordCountExceeded = ttsWordCount > 30;

  const handleSynthesize = async () => {
    if (!ttsInput.trim()) return;
    if (isTtsWordCountExceeded) {
      setTtsError("TTS input must be 30 words or fewer.");
      return;
    }

    setTtsLoading(true);
    setTtsError(null);

    try {
      const res = await api.synthesize({
        text: ttsInput.trim(),
        language: ttsLang,
        gender: ttsGender,
      });

      if (res.audioBase64) {
        const audioSrc = `data:${res.contentType || "audio/wav"};base64,${res.audioBase64}`;
        setTtsAudioUrl(audioSrc);
      } else {
        throw new Error("No audio payload returned from backend.");
      }
    } catch (err: any) {
      setTtsError(err.message || "Speech synthesis failed.");
    } finally {
      setTtsLoading(false);
    }
  };

  // -------------------------------------------------------------
  // Optical Character Recognition (OCR) State
  // -------------------------------------------------------------
  const [ocrLang, setOcrLang] = useState<SupportedLanguage>("en");
  const [ocrFile, setOcrFile] = useState<File | Blob | null>(null);
  const [ocrFileName, setOcrFileName] = useState<string>("");
  const [ocrPreviewUrl, setOcrPreviewUrl] = useState<string | null>(null);
  const [ocrResult, setOcrResult] = useState<string | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [ocrCopied, setOcrCopied] = useState(false);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ["image/jpeg", "image/png", "image/jpg"];
    if (!validTypes.includes(file.type) && !/\.(jpe?g|png)$/i.test(file.name)) {
      setOcrError("Only JPG, JPEG, or PNG images are supported.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setOcrError("Image size must be smaller than 5 MB.");
      return;
    }

    setOcrError(null);
    setOcrFile(file);
    setOcrFileName(file.name);
    setOcrPreviewUrl(URL.createObjectURL(file));
  };

  const handleOcrExtract = async () => {
    if (!ocrFile) {
      setOcrError("Please upload an image first.");
      return;
    }

    setOcrLoading(true);
    setOcrError(null);
    setOcrResult(null);

    try {
      const res = await api.ocrExtract(ocrFile, ocrLang, ocrFileName || "image.png");
      setOcrResult(res.extractedText);
    } catch (err: any) {
      setOcrError(err.message || "OCR text extraction failed.");
    } finally {
      setOcrLoading(false);
    }
  };

  const loadSampleOcrImage = async () => {
    try {
      const response = await fetch("/src/assets/hero.png");
      const blob = await response.blob();
      setOcrFile(blob);
      setOcrFileName("hero.png");
      setOcrPreviewUrl("/src/assets/hero.png");
      setOcrError(null);
    } catch {
      setOcrError("Could not load sample image.");
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Studio Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-gray-200 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-1 bg-[#e85d3f]/10 text-[#e85d3f] rounded-full uppercase tracking-wider">
              AnuvaadHub Studio
            </span>
            {healthStatus?.integrations?.anuvaadhubMode === "real" ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                13 Live Models Active
              </span>
            ) : (
              <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                Mode: {healthStatus?.integrations?.anuvaadhubMode || "loading..."}
              </span>
            )}
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 mt-2">
            Multilingual & Accessible AI Studio
          </h1>
          <p className="text-sm text-gray-600 mt-1 max-w-2xl">
            Test and interact with AnuvaadHub neural translation, speech recognition, text-to-speech synthesis, and optical character recognition across Indian languages.
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex bg-gray-100 p-1 rounded-2xl gap-1 self-start md:self-auto overflow-x-auto max-w-full">
          <button
            onClick={() => switchTab("mt")}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              activeTab === "mt"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Translate (MT)
          </button>
          <button
            onClick={() => switchTab("asr")}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              activeTab === "asr"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Speech (ASR)
          </button>
          <button
            onClick={() => switchTab("tts")}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              activeTab === "tts"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Voice (TTS)
          </button>
          <button
            onClick={() => switchTab("ocr")}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              activeTab === "ocr"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Vision (OCR)
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* SECTION 1: MACHINE TRANSLATION                                      */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === "mt" && (
        <div className="mt-8 space-y-6">
          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 md:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-gray-100 gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <span>Machine Translation</span>
                  <span className="text-xs font-normal px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md border border-blue-200">
                    4 Language Pairs
                  </span>
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Translate retail queries, item names, and customer requests (up to 50 words).
                </p>
              </div>

              {/* Pair Selector */}
              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-2xl p-1.5">
                <label htmlFor="mt-pair-select" className="text-xs font-medium text-gray-600 pl-2">
                  Pair:
                </label>
                <select
                  id="mt-pair-select"
                  value={currentPairKey}
                  onChange={(e) => handlePairChange(e.target.value as SupportedTranslationPair)}
                  className="bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#e85d3f]"
                >
                  <option value="en-te">English → Telugu</option>
                  <option value="te-en">Telugu → English</option>
                  <option value="en-hi">English → Hindi</option>
                  <option value="hi-en">Hindi → English</option>
                </select>
              </div>
            </div>

            {/* Quick Demo Samples */}
            <div className="mt-5">
              <span className="text-xs font-semibold uppercase text-gray-400 tracking-wider">
                Quick Demo Samples:
              </span>
              <div className="flex flex-wrap gap-2 mt-2">
                {SAMPLE_TRANSLATIONS.map((sample, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setMtSource(sample.source);
                      setMtTarget(sample.target);
                      setMtInput(sample.text);
                      setMtError(null);
                      setMtResult(null);
                    }}
                    className="text-xs bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-full px-3 py-1.5 transition-colors text-left"
                  >
                    <span className="font-medium text-[#e85d3f] mr-1">{sample.label}:</span>
                    "{sample.text.slice(0, 32)}..."
                  </button>
                ))}
              </div>
            </div>

            {/* Translation Input & Output Grid */}
            <div className="grid md:grid-cols-2 gap-6 mt-6">
              {/* Input Area */}
              <div className="flex flex-col">
                <div className="flex justify-between items-center text-xs font-medium text-gray-600 mb-2">
                  <span>Source Text ({mtSource.toUpperCase()})</span>
                  <span className={isMtWordCountExceeded ? "text-red-600 font-bold" : "text-gray-400"}>
                    {mtWordCount} / 50 words
                  </span>
                </div>
                <textarea
                  value={mtInput}
                  onChange={(e) => {
                    setMtInput(e.target.value);
                    if (mtError) setMtError(null);
                  }}
                  rows={5}
                  placeholder={`Enter text in ${mtSource === "en" ? "English" : mtSource === "hi" ? "Hindi" : "Telugu"}...`}
                  className={`w-full p-4 border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d3f] transition-all ${
                    isMtWordCountExceeded ? "border-red-400 bg-red-50/30" : "border-gray-200"
                  }`}
                />
                <div className="flex items-center justify-between mt-3">
                  <button
                    onClick={() => {
                      setMtInput("");
                      setMtResult(null);
                      setMtError(null);
                    }}
                    className="text-xs text-gray-500 hover:text-gray-800 underline"
                  >
                    Clear Input
                  </button>
                  <button
                    onClick={handleTranslate}
                    disabled={mtLoading || !mtInput.trim() || isMtWordCountExceeded}
                    className="btn-primary text-sm px-6 py-2.5 disabled:opacity-50 flex items-center gap-2"
                  >
                    {mtLoading ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                        Translating…
                      </>
                    ) : (
                      "Translate"
                    )}
                  </button>
                </div>
              </div>

              {/* Output Area */}
              <div className="flex flex-col">
                <div className="flex justify-between items-center text-xs font-medium text-gray-600 mb-2">
                  <span>Output Translation ({mtTarget.toUpperCase()})</span>
                  {mtResult && (
                    <span className="text-xs text-emerald-600 font-medium">✓ Verified Neural MT</span>
                  )}
                </div>
                <div className="w-full flex-1 min-h-[120px] p-4 bg-gray-50 border border-gray-200 rounded-2xl text-sm flex flex-col justify-between">
                  {mtResult ? (
                    <div className="font-medium text-gray-900 leading-relaxed whitespace-pre-wrap">
                      {mtResult}
                    </div>
                  ) : (
                    <div className="text-gray-400 italic text-sm my-auto">
                      {mtLoading ? "Translating via AnuvaadHub..." : "Translation output will appear here."}
                    </div>
                  )}

                  {mtResult && (
                    <div className="flex items-center justify-between pt-4 mt-4 border-t border-gray-200/60">
                      <button
                        onClick={() => copyToClipboard(mtResult, setMtCopied)}
                        className="text-xs font-semibold px-3 py-1.5 bg-white border border-gray-200 rounded-lg hover:border-gray-400 text-gray-700 flex items-center gap-1.5"
                      >
                        {mtCopied ? "✓ Copied" : "Copy Translation"}
                      </button>

                      <button
                        onClick={() => {
                          setTtsInput(mtResult);
                          setTtsLang(mtTarget);
                          switchTab("tts");
                        }}
                        className="text-xs font-medium text-[#e85d3f] hover:underline flex items-center gap-1"
                      >
                        🔊 Speak Result with TTS →
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Error Display */}
            {mtError && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700 flex items-start gap-2">
                <span className="font-bold">Error:</span>
                <span>{mtError}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* SECTION 2: SPEECH-TO-TEXT (ASR)                                     */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === "asr" && (
        <div className="mt-8 space-y-6">
          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 md:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-gray-100 gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <span>Automatic Speech Recognition (ASR)</span>
                  <span className="text-xs font-normal px-2 py-0.5 bg-purple-50 text-purple-700 rounded-md border border-purple-200">
                    WAV · $\le$ 20s
                  </span>
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Record live microphone voice or upload an audio WAV file (English, Hindi, or Telugu).
                </p>
              </div>

              {/* Language Selector */}
              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-2xl p-1.5">
                <label htmlFor="asr-lang-select" className="text-xs font-medium text-gray-600 pl-2">
                  Spoken Language:
                </label>
                <select
                  id="asr-lang-select"
                  value={asrLang}
                  onChange={(e) => setAsrLang(e.target.value as SupportedLanguage)}
                  className="bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#e85d3f]"
                >
                  <option value="en">English (en)</option>
                  <option value="hi">Hindi (hi)</option>
                  <option value="te">Telugu (te)</option>
                </select>
              </div>
            </div>

            {/* Input Options Grid */}
            <div className="grid md:grid-cols-2 gap-6 mt-6">
              {/* Option A: Microphone Recording */}
              <div className="border border-gray-200 rounded-2xl p-5 flex flex-col justify-between bg-gray-50/50">
                <div>
                  <h3 className="font-semibold text-sm text-gray-900 flex items-center gap-2">
                    <span>🎙️ Option 1: Live Voice Recording</span>
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">
                    Record using your browser microphone directly into 16-bit PCM WAV (max 20 seconds).
                  </p>
                </div>

                <div className="py-6 flex flex-col items-center justify-center">
                  {isRecording ? (
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center animate-pulse">
                        <div className="w-8 h-8 rounded-full bg-red-600"></div>
                      </div>
                      <div className="text-sm font-semibold text-red-600">
                        Recording: {recordDuration}s / 20s
                      </div>
                      <button
                        onClick={stopRecording}
                        className="px-5 py-2 bg-red-600 text-white rounded-full text-xs font-semibold hover:bg-red-700 shadow-sm"
                      >
                        Stop Recording
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3">
                      <button
                        onClick={startRecording}
                        className="px-6 py-3 bg-white border border-gray-300 rounded-full text-sm font-semibold text-gray-800 hover:border-[#e85d3f] hover:text-[#e85d3f] shadow-sm flex items-center gap-2"
                      >
                        <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                        Start Voice Recording
                      </button>
                      <span className="text-xs text-gray-400">Click to record live speech</span>
                    </div>
                  )}
                </div>

                <div className="text-center pt-2 border-t border-gray-200 text-xs text-gray-400">
                  Direct PCM 16kHz WAV encoding
                </div>
              </div>

              {/* Option B: Audio File Upload */}
              <div className="border border-gray-200 rounded-2xl p-5 flex flex-col justify-between bg-gray-50/50">
                <div>
                  <h3 className="font-semibold text-sm text-gray-900 flex items-center gap-2">
                    <span>📁 Option 2: Upload WAV Audio</span>
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">
                    Upload an audio file (.wav format, $\le 20$ seconds, up to 5 MB).
                  </p>
                </div>

                <div className="my-4">
                  <label className="border-2 border-dashed border-gray-200 hover:border-[#e85d3f] rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer bg-white transition-colors">
                    <span className="text-2xl mb-1">🎵</span>
                    <span className="text-xs font-semibold text-gray-700">Choose audio file</span>
                    <span className="text-xs text-gray-400 mt-0.5">WAV audio only</span>
                    <input
                      type="file"
                      accept=".wav,audio/wav"
                      onChange={handleAudioUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                  <button
                    onClick={loadSyntheticAudio}
                    className="text-xs text-[#e85d3f] hover:underline font-medium"
                  >
                    + Load Quick Sample Audio
                  </button>
                  <span className="text-xs text-gray-400">Max size 5 MB</span>
                </div>
              </div>
            </div>

            {/* Selected Audio Banner */}
            {asrFile && (
              <div className="mt-6 p-4 bg-purple-50/60 border border-purple-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center text-purple-700 font-bold text-sm">
                    WAV
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-gray-900">{asrFileName}</div>
                    <div className="text-xs text-gray-500">
                      {Math.round(asrFile.size / 1024)} KB · Selected for {asrLang.toUpperCase()} transcription
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setAsrFile(null);
                      setAsrFileName("");
                      setAsrResult(null);
                    }}
                    className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900 bg-white border border-gray-200 rounded-xl"
                  >
                    Remove
                  </button>
                  <button
                    onClick={handleTranscribe}
                    disabled={asrLoading}
                    className="btn-primary text-xs px-5 py-2 disabled:opacity-50 flex items-center gap-2"
                  >
                    {asrLoading ? (
                      <>
                        <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                        Recognizing Speech…
                      </>
                    ) : (
                      "Recognize Speech"
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Transcription Output */}
            {asrResult && (
              <div className="mt-6 p-5 bg-emerald-50/50 border border-emerald-200 rounded-2xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
                    Recognized Text Output:
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => copyToClipboard(asrResult, setAsrCopied)}
                      className="px-3 py-1 text-xs bg-white border border-emerald-200 rounded-lg text-emerald-800 hover:bg-emerald-50 font-medium"
                    >
                      {asrCopied ? "✓ Copied" : "Copy Text"}
                    </button>
                    <button
                      onClick={() => {
                        setMtInput(asrResult);
                        setMtSource(asrLang);
                        setMtTarget(asrLang === "en" ? "te" : "en");
                        switchTab("mt");
                      }}
                      className="px-3 py-1 text-xs bg-white border border-emerald-200 rounded-lg text-[#e85d3f] hover:bg-emerald-50 font-medium"
                    >
                      Translate This →
                    </button>
                  </div>
                </div>
                <div className="text-base font-semibold text-gray-900 mt-1 leading-relaxed">
                  "{asrResult}"
                </div>
              </div>
            )}

            {/* Error Banner */}
            {asrError && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700 flex items-start gap-2">
                <span className="font-bold">Error:</span>
                <span>{asrError}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* SECTION 3: TEXT-TO-SPEECH (TTS)                                     */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === "tts" && (
        <div className="mt-8 space-y-6">
          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 md:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-gray-100 gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <span>Text-to-Speech (TTS) Synthesis</span>
                  <span className="text-xs font-normal px-2 py-0.5 bg-amber-50 text-amber-700 rounded-md border border-amber-200">
                    WAV Output · $\le$ 30 Words
                  </span>
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Synthesize natural Indian speech in English, Hindi, and Telugu with female or male voice options.
                </p>
              </div>

              {/* Controls */}
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-2xl p-1.5">
                  <label htmlFor="tts-lang-select" className="text-xs font-medium text-gray-600 pl-1">
                    Language:
                  </label>
                  <select
                    id="tts-lang-select"
                    value={ttsLang}
                    onChange={(e) => setTtsLang(e.target.value as SupportedLanguage)}
                    className="bg-white border border-gray-200 rounded-xl px-2.5 py-1 text-xs font-semibold text-gray-800 focus:outline-none"
                  >
                    <option value="en">English (en)</option>
                    <option value="hi">Hindi (hi)</option>
                    <option value="te">Telugu (te)</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-2xl p-1.5">
                  <label htmlFor="tts-gender-select" className="text-xs font-medium text-gray-600 pl-1">
                    Voice:
                  </label>
                  <select
                    id="tts-gender-select"
                    value={ttsGender}
                    onChange={(e) => setTtsGender(e.target.value as "female" | "male")}
                    className="bg-white border border-gray-200 rounded-xl px-2.5 py-1 text-xs font-semibold text-gray-800 focus:outline-none"
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Sample Chips */}
            <div className="mt-5">
              <span className="text-xs font-semibold uppercase text-gray-400 tracking-wider">
                Quick Sample Phrases:
              </span>
              <div className="flex flex-wrap gap-2 mt-2">
                {SAMPLE_TTS.map((sample, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setTtsLang(sample.language);
                      setTtsGender(sample.gender);
                      setTtsInput(sample.text);
                      setTtsError(null);
                      setTtsAudioUrl(null);
                    }}
                    className="text-xs bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-full px-3 py-1.5 transition-colors text-left"
                  >
                    <span className="font-medium text-[#e85d3f] mr-1">{sample.label}:</span>
                    "{sample.text.slice(0, 30)}..."
                  </button>
                ))}
              </div>
            </div>

            {/* Input Box */}
            <div className="mt-6">
              <div className="flex justify-between items-center text-xs font-medium text-gray-600 mb-2">
                <span>Text to speak (Only letters, numbers, spaces, and Indic diacritics)</span>
                <span className={isTtsWordCountExceeded ? "text-red-600 font-bold" : "text-gray-400"}>
                  {ttsWordCount} / 30 words
                </span>
              </div>
              <textarea
                value={ttsInput}
                onChange={(e) => {
                  setTtsInput(e.target.value);
                  if (ttsError) setTtsError(null);
                }}
                rows={3}
                placeholder="Enter up to 30 words to synthesize..."
                className={`w-full p-4 border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d3f] transition-all ${
                  isTtsWordCountExceeded ? "border-red-400 bg-red-50/30" : "border-gray-200"
                }`}
              />

              <div className="flex items-center justify-between mt-3">
                <button
                  onClick={() => {
                    setTtsInput("");
                    setTtsAudioUrl(null);
                    setTtsError(null);
                  }}
                  className="text-xs text-gray-500 hover:text-gray-800 underline"
                >
                  Clear Text
                </button>
                <button
                  onClick={handleSynthesize}
                  disabled={ttsLoading || !ttsInput.trim() || isTtsWordCountExceeded}
                  className="btn-primary text-sm px-6 py-2.5 disabled:opacity-50 flex items-center gap-2"
                >
                  {ttsLoading ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      Generating Speech…
                    </>
                  ) : (
                    "🔊 Generate Speech"
                  )}
                </button>
              </div>
            </div>

            {/* Audio Player Card */}
            {ttsAudioUrl && (
              <div className="mt-6 p-5 bg-amber-50/50 border border-amber-200 rounded-2xl">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                    Generated Audio ({ttsLang.toUpperCase()} · {ttsGender.toUpperCase()}):
                  </span>
                  <a
                    href={ttsAudioUrl}
                    download={`accesscart-tts-${ttsLang}.wav`}
                    className="text-xs text-[#e85d3f] hover:underline font-semibold"
                  >
                    Download WAV ↓
                  </a>
                </div>
                <audio
                  controls
                  src={ttsAudioUrl}
                  className="w-full h-12 rounded-xl focus:outline-none"
                  autoPlay
                >
                  Your browser does not support audio playback.
                </audio>
              </div>
            )}

            {/* Error Banner */}
            {ttsError && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700 flex items-start gap-2">
                <span className="font-bold">Error:</span>
                <span>{ttsError}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* SECTION 4: OPTICAL CHARACTER RECOGNITION (OCR)                      */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === "ocr" && (
        <div className="mt-8 space-y-6">
          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 md:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-gray-100 gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <span>Optical Character Recognition (OCR)</span>
                  <span className="text-xs font-normal px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-md border border-emerald-200">
                    JPG / PNG · $\le$ 5 MB
                  </span>
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Scan package text, ingredient labels, and store signage in English, Hindi, or Telugu.
                </p>
              </div>

              {/* Language Selector */}
              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-2xl p-1.5">
                <label htmlFor="ocr-lang-select" className="text-xs font-medium text-gray-600 pl-2">
                  Script Language:
                </label>
                <select
                  id="ocr-lang-select"
                  value={ocrLang}
                  onChange={(e) => setOcrLang(e.target.value as SupportedLanguage)}
                  className="bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#e85d3f]"
                >
                  <option value="en">English (en)</option>
                  <option value="hi">Hindi (hi)</option>
                  <option value="te">Telugu (te)</option>
                </select>
              </div>
            </div>

            {/* OCR Layout Grid */}
            <div className="grid md:grid-cols-2 gap-6 mt-6">
              {/* Image Upload & Preview */}
              <div className="flex flex-col">
                <div className="flex justify-between items-center text-xs font-medium text-gray-600 mb-2">
                  <span>Image Upload</span>
                  <button
                    onClick={loadSampleOcrImage}
                    className="text-xs text-[#e85d3f] hover:underline font-medium"
                  >
                    + Load Demo Sample Image
                  </button>
                </div>

                {ocrPreviewUrl ? (
                  <div className="relative border border-gray-200 rounded-2xl overflow-hidden bg-gray-50 flex items-center justify-center p-2 min-h-[200px]">
                    <img
                      src={ocrPreviewUrl}
                      alt="Uploaded preview"
                      className="max-h-64 max-w-full object-contain rounded-xl"
                    />
                    <button
                      onClick={() => {
                        setOcrFile(null);
                        setOcrFileName("");
                        setOcrPreviewUrl(null);
                        setOcrResult(null);
                      }}
                      className="absolute top-3 right-3 bg-white/90 hover:bg-white text-gray-700 p-1.5 rounded-full shadow-sm text-xs border border-gray-200"
                    >
                      ✕ Clear
                    </button>
                  </div>
                ) : (
                  <label className="border-2 border-dashed border-gray-200 hover:border-[#e85d3f] rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer bg-gray-50/50 transition-colors min-h-[200px]">
                    <span className="text-3xl mb-2">📷</span>
                    <span className="text-sm font-semibold text-gray-700">Upload product image or label</span>
                    <span className="text-xs text-gray-400 mt-1">Accepts JPG, JPEG, or PNG (up to 5 MB)</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/jpg"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                )}

                <div className="flex items-center justify-between mt-3">
                  <span className="text-xs text-gray-400">
                    {ocrFileName ? `${ocrFileName} selected` : "No file selected"}
                  </span>
                  <button
                    onClick={handleOcrExtract}
                    disabled={ocrLoading || !ocrFile}
                    className="btn-primary text-sm px-6 py-2.5 disabled:opacity-50 flex items-center gap-2"
                  >
                    {ocrLoading ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                        Scanning Image…
                      </>
                    ) : (
                      "Extract Text"
                    )}
                  </button>
                </div>
              </div>

              {/* OCR Output Text */}
              <div className="flex flex-col">
                <div className="flex justify-between items-center text-xs font-medium text-gray-600 mb-2">
                  <span>Recognized Text ({ocrLang.toUpperCase()})</span>
                  {ocrResult && (
                    <span className="text-xs text-emerald-600 font-medium">✓ AnuvaadHub Decoded</span>
                  )}
                </div>

                <div className="w-full flex-1 min-h-[200px] p-4 bg-gray-50 border border-gray-200 rounded-2xl text-sm flex flex-col justify-between">
                  {ocrResult ? (
                    <div className="font-semibold text-gray-900 leading-relaxed whitespace-pre-wrap text-base">
                      {ocrResult}
                    </div>
                  ) : (
                    <div className="text-gray-400 italic text-sm my-auto">
                      {ocrLoading ? "Extracting text from image..." : "Extracted text will appear here."}
                    </div>
                  )}

                  {ocrResult && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-4 mt-4 border-t border-gray-200/60">
                      <button
                        onClick={() => copyToClipboard(ocrResult, setOcrCopied)}
                        className="text-xs font-semibold px-3 py-1.5 bg-white border border-gray-200 rounded-lg hover:border-gray-400 text-gray-700"
                      >
                        {ocrCopied ? "✓ Copied" : "Copy Text"}
                      </button>

                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => {
                            setMtInput(ocrResult);
                            setMtSource(ocrLang);
                            setMtTarget(ocrLang === "en" ? "te" : "en");
                            switchTab("mt");
                          }}
                          className="text-xs font-medium text-[#e85d3f] hover:underline"
                        >
                          Translate →
                        </button>
                        <button
                          onClick={() => {
                            setTtsInput(ocrResult);
                            setTtsLang(ocrLang);
                            switchTab("tts");
                          }}
                          className="text-xs font-medium text-purple-700 hover:underline"
                        >
                          🔊 Read with TTS →
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Error Banner */}
            {ocrError && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700 flex items-start gap-2">
                <span className="font-bold">Error:</span>
                <span>{ocrError}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
