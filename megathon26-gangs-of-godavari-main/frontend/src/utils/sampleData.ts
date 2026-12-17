/**
 * Sample demonstration data for quick 1-click testing in AccessCart Multilingual Studio.
 */

export const SAMPLE_TRANSLATIONS = [
  {
    label: "English → Telugu (Greeting)",
    source: "en" as const,
    target: "te" as const,
    text: "Hello, welcome to AccessCart. How may I help you today?",
  },
  {
    label: "Telugu → English (Inquiry)",
    source: "te" as const,
    target: "en" as const,
    text: "హలో, ఈ రోజటి తాజా పండ్లు మరియు కూరగాయలు ఉన్నాయా?",
  },
  {
    label: "English → Hindi (Product)",
    source: "en" as const,
    target: "hi" as const,
    text: "Wireless bluetooth earphones with active noise cancellation and long battery life.",
  },
  {
    label: "Hindi → English (Grocery)",
    source: "hi" as const,
    target: "en" as const,
    text: "नमस्ते, मुझे दो पैकेट ताजा दूध और ब्रेड चाहिए।",
  },
];

export const SAMPLE_TTS = [
  {
    label: "English (Welcome)",
    language: "en" as const,
    gender: "female" as const,
    text: "Welcome to AccessCart. Your accessible shopping cart has three fresh items.",
  },
  {
    label: "Hindi (Greetings)",
    language: "hi" as const,
    gender: "female" as const,
    text: "एक्सेसकार्ट में आपका स्वागत है। सभी उत्पाद रियायती मूल्य पर उपलब्ध हैं।",
  },
  {
    label: "Telugu (Notification)",
    language: "te" as const,
    gender: "female" as const,
    text: "యాక్సెస్ కార్ట్ కు స్వాగతం. మీ ఆర్డర్ విజయవంతంగా పూర్తయింది.",
  },
];

/**
 * Generates a clean synthetic PCM WAV blob with a tone for immediate ASR demo if user has no audio file.
 */
export function generateSyntheticWavBlob(durationSeconds = 2, frequency = 440): Blob {
  const sampleRate = 16000;
  const numSamples = sampleRate * durationSeconds;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  // RIFF header
  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeString(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const sample = Math.sin(2 * Math.PI * frequency * t) * 0.5;
    view.setInt16(44 + i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }

  return new Blob([view], { type: "audio/wav" });
}
