import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "../api/client";

export default function Home() {
  const [cats, setCats] = useState<string[]>([]);
  const [featured, setFeatured] = useState<any[]>([]);
  const [healthStatus, setHealthStatus] = useState<any>(null);

  useEffect(() => {
    api.categories()
      .then((d) => setCats(d.categories || []))
      .catch(() => {});
    api.getProducts({ pageSize: 4 })
      .then((d) => setFeatured(d.items || []))
      .catch(() => {});
    api.healthIntegrations()
      .then((d) => setHealthStatus(d))
      .catch(() => {});
  }, []);

  const isReal = healthStatus?.integrations?.anuvaadhubMode === "real";

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-orange-50/50 to-transparent pt-12 pb-8 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-12">
            <div className="max-w-2xl space-y-6">
              {/* Status Badge */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-gray-200 shadow-sm text-xs">
                <span className={`w-2 h-2 rounded-full ${isReal ? "bg-emerald-500 animate-pulse" : "bg-blue-500"}`}></span>
                <span className="font-semibold text-gray-800">
                  {isReal ? "AnuvaadHub Live: 13 Models Connected" : "AccessCart Multilingual Engine"}
                </span>
                <span className="text-gray-400">·</span>
                <span className="text-gray-500 font-medium">English · Hindi · Telugu</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-gray-900 leading-[1.1]">
                Inclusive e-commerce,{" "}
                <span className="text-[#e85d3f]">built for every Indian.</span>
              </h1>

              <p className="text-lg text-gray-600 leading-relaxed max-w-xl">
                Break language and physical barriers in retail. AccessCart delivers seamless speech recognition, real-time translation, voice synthesis, and visual label OCR powered by IIIT AnuvaadHub AI.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/tools"
                  className="btn-primary text-sm px-7 py-3.5 shadow-md shadow-[#e85d3f]/20 flex items-center gap-2"
                >
                  <span>Launch Multilingual Studio</span>
                  <span>→</span>
                </Link>
                <Link
                  to="/catalogue"
                  className="bg-white border border-gray-300 hover:border-gray-400 text-gray-800 rounded-full px-7 py-3.5 text-sm font-semibold transition-colors"
                >
                  Browse Store
                </Link>
                <Link
                  to="/assistant"
                  className="text-gray-600 hover:text-gray-900 px-5 py-3.5 text-sm font-semibold flex items-center gap-1.5"
                >
                  <span>🤖 Ask AI Assistant</span>
                </Link>
              </div>

              {/* Category Pills */}
              <div className="pt-4">
                <span className="text-xs font-semibold uppercase text-gray-400 tracking-wider">
                  Popular Categories:
                </span>
                <div className="flex flex-wrap gap-2 mt-2">
                  {cats.map((c) => (
                    <Link
                      key={c}
                      to={`/catalogue?category=${encodeURIComponent(c)}`}
                      className="bg-white border border-gray-200 hover:border-[#e85d3f] rounded-full px-3.5 py-1.5 text-xs font-medium text-gray-700 transition-colors shadow-2xs"
                    >
                      {c}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Hero Interactive Card Preview */}
            <div className="w-full lg:max-w-md bg-white border border-gray-200 rounded-3xl p-6 shadow-xl shadow-gray-200/50 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Live Capability Matrix
                </span>
                <span className="text-xs text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Ready to Demo
                </span>
              </div>

              <div className="space-y-3">
                <div className="p-3 bg-blue-50/60 border border-blue-100 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">🌐</span>
                    <div>
                      <div className="text-xs font-bold text-gray-900">Neural Translation</div>
                      <div className="text-[11px] text-gray-500">4 pairs: EN ↔ TE & EN ↔ HI</div>
                    </div>
                  </div>
                  <Link to="/tools?tab=mt" className="text-xs text-[#e85d3f] font-semibold hover:underline">
                    Try MT →
                  </Link>
                </div>

                <div className="p-3 bg-purple-50/60 border border-purple-100 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">🎙️</span>
                    <div>
                      <div className="text-xs font-bold text-gray-900">Speech Recognition (ASR)</div>
                      <div className="text-[11px] text-gray-500">Mic & WAV upload (EN, HI, TE)</div>
                    </div>
                  </div>
                  <Link to="/tools?tab=asr" className="text-xs text-[#e85d3f] font-semibold hover:underline">
                    Try ASR →
                  </Link>
                </div>

                <div className="p-3 bg-amber-50/60 border border-amber-100 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">🔊</span>
                    <div>
                      <div className="text-xs font-bold text-gray-900">Voice Synthesis (TTS)</div>
                      <div className="text-[11px] text-gray-500">Natural voice in male/female</div>
                    </div>
                  </div>
                  <Link to="/tools?tab=tts" className="text-xs text-[#e85d3f] font-semibold hover:underline">
                    Try TTS →
                  </Link>
                </div>

                <div className="p-3 bg-emerald-50/60 border border-emerald-100 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">📷</span>
                    <div>
                      <div className="text-xs font-bold text-gray-900">Visual Package OCR</div>
                      <div className="text-[11px] text-gray-500">Label scanning in 3 scripts</div>
                    </div>
                  </div>
                  <Link to="/tools?tab=ocr" className="text-xs text-[#e85d3f] font-semibold hover:underline">
                    Try OCR →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
            Four Core Multilingual Capabilities
          </h2>
          <p className="text-sm text-gray-600 mt-2">
            Each feature is powered by custom fine-tuned AnuvaadHub endpoints running on IIIT Canvas infrastructure.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1: Translation */}
          <Link
            to="/tools?tab=mt"
            className="card p-6 hover:shadow-md transition-shadow group flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                🌐
              </div>
              <h3 className="font-bold text-gray-900 text-lg">Machine Translation</h3>
              <p className="text-xs text-gray-600 mt-2 leading-relaxed">
                Seamless real-time text translation between English, Hindi, and Telugu with strict 50-word input limits and grounded retail vocabularies.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-xs font-semibold text-[#e85d3f]">
              <span>Test MT Models</span>
              <span>→</span>
            </div>
          </Link>

          {/* Card 2: ASR */}
          <Link
            to="/tools?tab=asr"
            className="card p-6 hover:shadow-md transition-shadow group flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                🎙️
              </div>
              <h3 className="font-bold text-gray-900 text-lg">Speech-to-Text (ASR)</h3>
              <p className="text-xs text-gray-600 mt-2 leading-relaxed">
                Transcribe spoken audio queries using live microphone recording or WAV uploads. Supports English, Hindi, and Telugu dialects.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-xs font-semibold text-[#e85d3f]">
              <span>Test ASR Voice</span>
              <span>→</span>
            </div>
          </Link>

          {/* Card 3: TTS */}
          <Link
            to="/tools?tab=tts"
            className="card p-6 hover:shadow-md transition-shadow group flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                🔊
              </div>
              <h3 className="font-bold text-gray-900 text-lg">Text-to-Speech (TTS)</h3>
              <p className="text-xs text-gray-600 mt-2 leading-relaxed">
                Generate high-clarity voice output in female or male voices. Automatically plays back via native HTML5 audio controls.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-xs font-semibold text-[#e85d3f]">
              <span>Synthesize Voice</span>
              <span>→</span>
            </div>
          </Link>

          {/* Card 4: OCR */}
          <Link
            to="/tools?tab=ocr"
            className="card p-6 hover:shadow-md transition-shadow group flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                📷
              </div>
              <h3 className="font-bold text-gray-900 text-lg">Image-to-Text (OCR)</h3>
              <p className="text-xs text-gray-600 mt-2 leading-relaxed">
                Scan package labels, price tags, and expiry dates from uploaded photos in Latin, Devanagari, and Telugu scripts.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-xs font-semibold text-[#e85d3f]">
              <span>Scan Product Label</span>
              <span>→</span>
            </div>
          </Link>
        </div>
      </section>

      {/* Accessibility Adaptations Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-white border border-gray-200 rounded-3xl p-8 sm:p-10 shadow-sm">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-[#e85d3f] uppercase tracking-wider">
              Accessibility First
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">
              Personalized adaptations without compromising product facts
            </h2>
            <p className="text-sm text-gray-600 mt-2">
              AccessCart supports user-driven accessibility preferences for visual, hearing, hand-motor, and ageing-friendly shopping.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
              <div className="font-semibold text-sm text-gray-900">👁️ Visual Support</div>
              <div className="text-xs text-gray-500 mt-1">Screen-reader labels, high contrast, scalable typography.</div>
            </div>
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
              <div className="font-semibold text-sm text-gray-900">👂 Hearing Support</div>
              <div className="text-xs text-gray-500 mt-1">Full text transcriptions and visual captions for voice actions.</div>
            </div>
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
              <div className="font-semibold text-sm text-gray-900">✋ Hand-Motor</div>
              <div className="text-xs text-gray-500 mt-1">Minimum 44px touch targets, full keyboard navigation.</div>
            </div>
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
              <div className="font-semibold text-sm text-gray-900">👵 Ageing-Friendly</div>
              <div className="text-xs text-gray-500 mt-1">Step-by-step guidance, plain language explanations.</div>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <Link to="/preferences" className="text-xs font-semibold text-[#e85d3f] hover:underline">
              Configure Your Preferences →
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Catalogue Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Featured Products</h2>
            <p className="text-xs text-gray-500 mt-0.5">Explore sample accessible catalog items</p>
          </div>
          <Link to="/catalogue" className="text-sm font-semibold text-[#e85d3f] hover:underline">
            View All Catalogue →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {featured.map((p) => (
            <Link
              key={p.id}
              to={`/products/${p.id}`}
              className="card p-3.5 hover:shadow-md transition-shadow group flex flex-col justify-between"
            >
              <div>
                <div className="overflow-hidden rounded-xl bg-gray-100 h-40">
                  <img
                    src={p.images?.[0]?.url}
                    alt={p.images?.[0]?.alt || p.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <div className="font-semibold text-sm mt-3 line-clamp-1 text-gray-900">{p.name}</div>
                <div className="text-xs text-gray-500 mt-0.5">{p.category}</div>
              </div>
              <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-100">
                <span className="text-[#e85d3f] font-bold text-sm">₹{p.price}</span>
                <span className="text-[11px] text-gray-400 font-medium">Details →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
