import { Link, useNavigate, useLocation } from "react-router-dom";
import { usePrefs } from "../store/preferences";
import { useState } from "react";

export default function Header() {
  const { prefs, setPrefs } = usePrefs();
  const [q, setQ] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        {/* Brand & Desktop Nav */}
        <div className="flex items-center gap-6">
          <Link to="/" className="text-2xl font-black tracking-tight text-gray-900 flex items-center gap-1.5">
            <span className="text-[#e85d3f]">Access</span>Cart
          </Link>

          <nav className="hidden md:flex items-center gap-5 text-sm font-medium">
            <Link
              to="/tools"
              className={`px-3 py-1.5 rounded-full transition-colors flex items-center gap-1.5 ${
                isActive("/tools")
                  ? "bg-[#e85d3f]/10 text-[#e85d3f] font-semibold"
                  : "text-gray-700 hover:text-[#e85d3f]"
              }`}
            >
              <span>✨ AI Studio</span>
            </Link>
            <Link
              to="/catalogue"
              className={`hover:text-[#e85d3f] transition-colors ${
                isActive("/catalogue") ? "text-[#e85d3f] font-semibold" : "text-gray-600"
              }`}
            >
              Catalogue
            </Link>
            <Link
              to="/assistant"
              className={`hover:text-[#e85d3f] transition-colors ${
                isActive("/assistant") ? "text-[#e85d3f] font-semibold" : "text-gray-600"
              }`}
            >
              AI Assistant
            </Link>
            <Link
              to="/cart"
              className={`hover:text-[#e85d3f] transition-colors ${
                isActive("/cart") ? "text-[#e85d3f] font-semibold" : "text-gray-600"
              }`}
            >
              Cart
            </Link>
          </nav>
        </div>

        {/* Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) navigate(`/catalogue?q=${encodeURIComponent(q.trim())}`);
          }}
          className="hidden sm:flex flex-1 max-w-xs md:max-w-md mx-2"
        >
          <label htmlFor="search-input" className="sr-only">
            Search products
          </label>
          <div className="relative w-full">
            <input
              id="search-input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search products, groceries…"
              className="w-full bg-gray-50 border border-gray-200 rounded-full pl-4 pr-16 py-2 text-xs focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#e85d3f] transition-all"
            />
            <button
              type="submit"
              className="absolute right-1 top-1 bottom-1 px-3 bg-[#e85d3f] text-white rounded-full text-xs font-semibold hover:bg-[#d14e33]"
            >
              Go
            </button>
          </div>
        </form>

        {/* Right Tools (Language, Prefs, Mobile Toggle) */}
        <div className="flex items-center gap-2">
          {/* Language Selector */}
          <select
            aria-label="Language selection"
            value={prefs.language}
            onChange={(e) => setPrefs((p) => ({ ...p, language: e.target.value as any }))}
            className="border border-gray-200 rounded-full px-2.5 py-1.5 text-xs font-bold text-gray-700 bg-gray-50 hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#e85d3f]"
          >
            <option value="en">EN</option>
            <option value="hi">HI (हिंदी)</option>
            <option value="te">TE (తెలుగు)</option>
          </select>

          {/* Accessibility Settings */}
          <Link
            to="/preferences"
            className="hidden sm:inline-flex border border-gray-200 hover:border-gray-300 rounded-full px-3.5 py-1.5 text-xs font-semibold text-gray-700 bg-gray-50 hover:bg-white transition-colors"
          >
            ⚙️ Preferences
          </Link>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-gray-600 hover:text-gray-900 rounded-lg focus:outline-none"
            aria-label="Toggle navigation menu"
          >
            <span className="text-xl">{mobileMenuOpen ? "✕" : "☰"}</span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-3 space-y-2">
          <Link
            to="/tools"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-xl text-sm font-semibold text-[#e85d3f] bg-orange-50"
          >
            ✨ Multilingual AI Studio
          </Link>
          <Link
            to="/catalogue"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-xl text-sm text-gray-700 hover:bg-gray-50"
          >
            🛍️ Store Catalogue
          </Link>
          <Link
            to="/assistant"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-xl text-sm text-gray-700 hover:bg-gray-50"
          >
            🤖 AI Shopping Assistant
          </Link>
          <Link
            to="/cart"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-xl text-sm text-gray-700 hover:bg-gray-50"
          >
            🛒 Cart
          </Link>
          <Link
            to="/preferences"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-xl text-sm text-gray-700 hover:bg-gray-50"
          >
            ⚙️ Accessibility Preferences
          </Link>
        </div>
      )}
    </header>
  );
}
