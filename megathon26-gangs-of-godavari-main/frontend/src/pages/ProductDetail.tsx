import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api/client";
import { usePrefs } from "../store/preferences";

export default function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState<any>(null);
  const [err, setErr] = useState("");
  const { cartSessionId, setCartSessionId } = usePrefs();
  const [msg, setMsg] = useState("");
  useEffect(()=>{ if(!id) return; api.getProduct(id).then(d=>setProduct(d.product)).catch(e=>setErr(e.message)); },[id]);
  if (err) return <div role="alert" className="max-w-3xl mx-auto p-6"><p>{err}</p><Link to="/catalogue" className="underline">Back to catalogue</Link></div>;
  if (!product) return <p className="p-6" role="status">Loading…</p>;
  return (
    <div className="max-w-7xl mx-auto px-4 py-6 grid md:grid-cols-2 gap-8">
      <img src={product.images?.[0]?.url} alt={product.images?.[0]?.alt || product.name} className="w-full h-[420px] object-cover rounded-2xl" />
      <div>
        <h1 className="text-3xl font-bold">{product.name}</h1>
        <p className="text-gray-600 mt-1">{product.brand} · {product.category}</p>
        <p className="text-2xl font-semibold text-[#e85d3f] mt-3">₹{product.price} <span className="text-sm text-gray-500">{product.currency}</span></p>
        <p className={`text-sm mt-1 ${product.availability==="out_of_stock" ? "text-red-600" : "text-green-700"}`}>{product.availability==="in_stock" ? "In stock" : product.availability==="out_of_stock" ? "Out of stock" : "Availability unknown"}</p>
        <p className="mt-4 leading-relaxed">{product.description}</p>
        <div className="mt-3 flex items-center gap-2">
          <button
            onClick={async () => {
              try {
                setMsg("Generating speech description...");
                const cleanText = `${product.name}. ${product.description}`.replace(/[^a-zA-Z0-9\s]/g, " ").trim().split(/\s+/).slice(0, 20).join(" ");
                const res = await api.synthesize({ text: cleanText, language: "en", gender: "female" });
                if (res.audioBase64) {
                  const audio = new Audio(`data:${res.contentType || "audio/wav"};base64,${res.audioBase64}`);
                  audio.play();
                  setMsg("Playing audio description.");
                }
              } catch (e: any) {
                setMsg(e.message || "Could not play audio.");
              }
            }}
            className="text-xs font-semibold px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-full flex items-center gap-1.5 transition-colors"
          >
            <span>🔊 Read Aloud</span>
          </button>
          <Link
            to={`/tools?tab=mt`}
            className="text-xs text-[#e85d3f] hover:underline font-medium"
          >
            Translate in Studio →
          </Link>
        </div>
        {product.isSampleData && <p className="text-xs text-gray-400 mt-1">Demo data — source: {product.source}</p>}
        <div className="mt-4">
          <h2 className="font-semibold">Specifications</h2>
          {Object.keys(product.specifications||{}).length===0 ? <p className="text-sm text-gray-500">No specifications available.</p> :
            <dl className="grid grid-cols-2 gap-2 mt-2 text-sm">
              {Object.entries(product.specifications).map(([k,v]:any)=><div key={k} className="border rounded-xl px-3 py-2"><dt className="text-gray-500">{k}</dt><dd className="font-medium">{String(v)}</dd></div>)}
            </dl>}
        </div>
        {product.reviews ? (
          <div className="mt-4">
            <h2 className="font-semibold">Reviews ({product.reviewCount})</h2>
            <p className="text-sm text-gray-600">Rating: {product.rating ?? "unknown"}</p>
            <ul className="mt-2 space-y-2">
              {product.reviews.map((r:any)=><li key={r.id} className="border rounded-xl p-3 text-sm"><span className="font-medium">{r.rating}★</span> — {r.text} {r.author && <span className="text-gray-500">· {r.author}</span>}</li>)}
            </ul>
          </div>
        ) : <p className="text-sm text-gray-500 mt-4">No review information available.</p>}
        <div className="mt-6 flex gap-3">
          <button
            disabled={product.availability==="out_of_stock"}
            onClick={async()=>{
              try { const res = await api.addToCart({ productId: product.id, quantity:1, sessionId: cartSessionId||undefined }); setCartSessionId(res.cart.sessionId); setMsg("Added to cart"); } catch(e:any){ setMsg(e.message); }
            }}
            className="btn-primary disabled:opacity-50 min-h-[44px]">Add to cart</button>
          <Link to="/cart" className="border rounded-full px-6 py-3">View cart</Link>
        </div>
        {msg && <p role="status" aria-live="polite" className="mt-3 text-sm">{msg}</p>}
        <Link to={`/compare?ids=${product.id}`} className="underline text-sm mt-3 inline-block">Compare</Link>
      </div>
    </div>
  );
}
