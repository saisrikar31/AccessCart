export type BhashiniStatus = "mock";

export function bhashiniStatus(): BhashiniStatus {
  // These operations are mocks regardless of whether credentials are present.
  return "mock";
}

// Mock adapters - real implementation would call ULCA/Bhashini per provided docs
export async function mockTranscribe(_audio: Buffer): Promise<{ text: string; language: string }> {
  return { text: "[mock transcription] headphones under 4000", language: "en" };
}
export async function mockTranslate(text: string, source: string, target: string): Promise<string> {
  if (source===target) return text;
  // Simple mock: prefix to show translation occurred
  return `[${source}->${target}] ${text}`;
}
export async function mockSynthesize(text: string): Promise<{ audioBase64: string; contentType: string }> {
  return { audioBase64: Buffer.from(text).toString("base64"), contentType: "audio/mpeg" };
}
