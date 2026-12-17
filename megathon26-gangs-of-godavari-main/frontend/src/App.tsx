import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { PrefsProvider } from "./store/preferences";
import Header from "./components/Header";
import Home from "./pages/Home";
import Catalogue from "./pages/Catalogue";
import ProductDetail from "./pages/ProductDetail";
import Assistant from "./pages/Assistant";
import Compare from "./pages/Compare";
import Cart from "./pages/Cart";
import Preferences from "./pages/Preferences";
import Tools from "./pages/Tools";

export default function App() {
  return (
    <PrefsProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-[#fdfbf7] flex flex-col justify-between">
          <div>
            <Header />
            <main>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/tools" element={<Tools />} />
                <Route path="/translation" element={<Navigate to="/tools?tab=mt" replace />} />
                <Route path="/speech" element={<Navigate to="/tools?tab=asr" replace />} />
                <Route path="/tts" element={<Navigate to="/tools?tab=tts" replace />} />
                <Route path="/ocr" element={<Navigate to="/tools?tab=ocr" replace />} />
                <Route path="/catalogue" element={<Catalogue />} />
                <Route path="/products/:id" element={<ProductDetail />} />
                <Route path="/assistant" element={<Assistant />} />
                <Route path="/compare" element={<Compare />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/preferences" element={<Preferences />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
          <footer className="border-t border-gray-200 bg-white/70 py-8 text-center text-xs text-gray-500">
            <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="font-bold text-gray-800">AccessCart</span>
                <span>—</span>
                <span>AI-driven Multilingual & Accessible E-Commerce</span>
              </div>
              <div className="flex items-center gap-4 text-xs text-gray-400">
                <span>Powered by AnuvaadHub</span>
                <span>·</span>
                <span>Megathon X Prototype</span>
              </div>
            </div>
          </footer>
        </div>
      </BrowserRouter>
    </PrefsProvider>
  );
}
