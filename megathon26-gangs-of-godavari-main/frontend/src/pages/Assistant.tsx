import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { usePrefs } from "../store/preferences";
import { WavRecorder } from "../utils/wavRecorder";

export default function Assistant() {
  const { prefs } = usePrefs();
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const recorderRef = useRef<WavRecorder | null>(null);

  async function send(textToSend?: string) {
    const text = textToSend || input;
    if (!text.trim()) return;
    setInput("");
    setErr("");
    setMsgs((m) => [...m, { role: "user", text }]);
    setLoading(true);
    try {
      const res = await api.assistantChat({
        text,
        language: prefs.language,
        accessibilityPreferences: {
          simpleExplanations: prefs.simpleExplanations,
          visual: prefs.visual,
          hearing: prefs.hearing,
          handMotor: prefs.handMotor,
          ageingFriendly: prefs.ageingFriendly,
          textSize: prefs.textSize,
        },
      });
      setMsgs((m) => [...m, { role: "assistant", ...res }]);
    } catch (e: any) {
      setErr(e.message || "Could not reach assistant service.");
    } finally {
      setLoading(false);
    }
  }

  const startVoiceInput = async () => {
    try {
      setErr("");
      const recorder = new WavRecorder();
      recorderRef.current = recorder;
      await recorder.start();
      setIsRecording(true);
    } catch (e: any) {
      setErr(e.message || "Microphone access denied.");
    }
  };

  const stopVoiceInput = async () => {
    if (!recorderRef.current || !isRecording) return;
    try {
      setTranscribing(true);
      const { blob } = await recorderRef.current.stop();
      setIsRecording(false);
      recorderRef.current = null;

      const res = await api.transcribe(blob, prefs.language, "assistant-voice.wav");
      if (res.text) {
        setInput(res.text);
        send(res.text);
      }
    } catch (e: any) {
      setErr(e.message || "Could not transcribe speech.");
      setIsRecording(false);
    } finally {
      setTranscribing(false);
    }
  };

  const speakText = async (textToSpeak: string) => {
    try {
      const clean = textToSpeak.replace(/[^a-zA-Z0-9\s\u0900-\u097F\u0C00-\u0C7F]/g, " ").trim().split(/\s+/).slice(0, 25).join(" ");
      const res = await api.synthesize({
        text: clean,
        language: prefs.language,
        gender: "female",
      });
      if (res.audioBase64) {
        const audio = new Audio(`data:${res.contentType || "audio/wav"};base64,${res.audioBase64}`);
        audio.play();
      }
    } catch (e: any) {
      setErr(e.message || "Voice playback failed.");
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between pb-4 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AI Shopping Assistant</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Voice-enabled retail shopping helper. Spoken and text query support across English, Hindi, and Telugu.
          </p>
        </div>
        <Link
          to="/tools"
          className="text-xs font-semibold px-3 py-1.5 rounded-full bg-orange-50 text-[#e85d3f] border border-orange-200 hover:bg-orange-100"
        >
          Open AI Studio →
        </Link>
      </div>

      {/* Suggested Chips */}
      <div className="flex flex-wrap gap-2 mt-4">
        <button
          onClick={() => send("headphones under 4000")}
          className="text-xs bg-white border border-gray-200 rounded-full px-3 py-1 text-gray-600 hover:border-[#e85d3f]"
        >
          🎧 "Headphones under 4000"
        </button>
        <button
          onClick={() => send("running shoes with cushioning")}
          className="text-xs bg-white border border-gray-200 rounded-full px-3 py-1 text-gray-600 hover:border-[#e85d3f]"
        >
          👟 "Running shoes with cushioning"
        </button>
        <button
          onClick={() => send("organic green tea")}
          className="text-xs bg-white border border-gray-200 rounded-full px-3 py-1 text-gray-600 hover:border-[#e85d3f]"
        >
          🍵 "Organic green tea"
        </button>
      </div>

      <div className="mt-4 border border-gray-200 rounded-3xl p-5 min-h-[380px] bg-white space-y-4 shadow-sm flex flex-col justify-between" aria-live="polite">
        <div className="space-y-3 overflow-y-auto max-h-[480px] pr-1">
          {msgs.length === 0 && (
            <div className="text-center py-16 text-gray-400 text-sm">
              <span className="text-3xl block mb-2">🤖</span>
              Ask anything about products, prices, reviews, or speak via microphone.
            </div>
          )}

          {msgs.map((m, i) => (
            <div
              key={i}
              className={
                m.role === "user"
                  ? "bg-orange-50/70 border border-orange-100 rounded-2xl p-3.5 ml-8"
                  : "bg-gray-50/70 border border-gray-100 rounded-2xl p-3.5 mr-8"
              }
            >
              <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                <span className="font-semibold uppercase tracking-wider">
                  {m.role === "user" ? "You" : "AccessCart Assistant"}
                </span>
                {m.role === "assistant" && (
                  <button
                    onClick={() => speakText(m.text || m.responseText)}
                    className="text-xs text-[#e85d3f] hover:underline font-semibold flex items-center gap-1"
                  >
                    🔊 Read Aloud
                  </button>
                )}
              </div>

              <div
                style={{
                  fontSize:
                    prefs.textSize === "xlarge"
                      ? "1.25rem"
                      : prefs.textSize === "large"
                      ? "1.1rem"
                      : undefined,
                }}
                className="text-gray-900 leading-relaxed text-sm"
              >
                {m.text || m.responseText}
              </div>

              {m.products?.length > 0 && (
                <div className="grid grid-cols-2 gap-2 mt-3 pt-2 border-t border-gray-200/50">
                  {m.products.map((p: any) => (
                    <Link
                      key={p.id}
                      to={`/products/${p.id}`}
                      className="border border-gray-200 bg-white rounded-xl p-2.5 text-xs hover:border-[#e85d3f] transition-colors"
                    >
                      <div className="font-semibold text-gray-900 line-clamp-1">{p.name}</div>
                      <div className="text-[#e85d3f] font-bold mt-0.5">₹{p.price}</div>
                    </Link>
                  ))}
                </div>
              )}

              {m.requiresConfirmation && (
                <div className="mt-2 text-xs bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-amber-900">
                  {m.confirmationMessage}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="p-3 bg-gray-50 rounded-2xl text-xs text-gray-500 animate-pulse flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#e85d3f]"></span>
              <span>Thinking…</span>
            </div>
          )}

          {transcribing && (
            <div className="p-3 bg-purple-50 rounded-2xl text-xs text-purple-700 animate-pulse flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-500"></span>
              <span>Transcribing voice query via AnuvaadHub ASR…</span>
            </div>
          )}
        </div>

        {err && (
          <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600">
            {err}
          </div>
        )}
      </div>

      {/* Input Form with Voice Support */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex gap-2 mt-4 items-center"
      >
        <label htmlFor="assistant-input" className="sr-only">
          Message input
        </label>
        <input
          id="assistant-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask assistant in ${prefs.language === "en" ? "English" : prefs.language === "hi" ? "Hindi" : "Telugu"}…`}
          className="flex-1 border border-gray-200 rounded-full px-5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d3f] min-h-[46px] shadow-2xs"
        />

        {/* Microphone Button */}
        {isRecording ? (
          <button
            type="button"
            onClick={stopVoiceInput}
            className="px-4 py-3 bg-red-600 text-white rounded-full text-xs font-semibold animate-pulse hover:bg-red-700 min-h-[46px] shadow-sm flex items-center gap-1.5"
          >
            <span>⏹</span> Stop
          </button>
        ) : (
          <button
            type="button"
            onClick={startVoiceInput}
            className="px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full text-xs font-semibold min-h-[46px] flex items-center gap-1.5 border border-gray-200 transition-colors"
            title="Speak with microphone"
          >
            <span>🎙️</span>
            <span className="hidden sm:inline">Voice</span>
          </button>
        )}

        <button
          type="submit"
          disabled={!input.trim()}
          className="btn-primary min-h-[46px] text-xs px-6 disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </div>
  );
}
