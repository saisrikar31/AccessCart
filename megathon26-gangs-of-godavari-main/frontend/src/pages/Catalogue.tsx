import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/client";

export default function Catalogue() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const q = params.get("q")||"";
  const category = params.get("category")||"";
  const minPrice = params.get("minPrice")||"";
  const maxPrice = params.get("maxPrice")||"";
  const [, setFilters] = useState<any>(null);

  useEffect(() => {
    api.getFilters().then(setFilters).catch(() => {});
  }, []);
  useEffect(()=>{
    setLoading(true); setErr("");
    const query: any = {};
    if (q) query.q=q; if (category) query.category=category; if (minPrice) query.minPrice=minPrice; if (maxPrice) query.maxPrice=maxPrice;
    query.page = params.get("page")||1;
    api.search(query).then(setData).catch(e=>setErr(e.message)).finally(()=>setLoading(false));
  },[params.toString()]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <form onSubmit={e=>{e.preventDefault();}} className="flex flex-wrap gap-2 mb-4">
        <input aria-label="Category" placeholder="Category" value={category} onChange={e=>{params.set("category",e.target.value); if(!e.target.value) params.delete("category"); setParams(params);}} className="border rounded-full px-3 py-2 text-sm" />
        <input aria-label="Max price" placeholder="Max price" type="number" value={maxPrice} onChange={e=>{params.set("maxPrice",e.target.value); if(!e.target.value) params.delete("maxPrice"); setParams(params);}} className="border rounded-full px-3 py-2 text-sm w-32" />
        <input aria-label="Min price" placeholder="Min price" type="number" value={minPrice} onChange={e=>{params.set("minPrice",e.target.value); if(!e.target.value) params.delete("minPrice"); setParams(params);}} className="border rounded-full px-3 py-2 text-sm w-32" />
        <span className="text-sm text-gray-500 self-center">{data ? `${data.total} results` : ""}</span>
      </form>
      {loading && <p role="status">Loading…</p>}
      {err && <div role="alert" className="border border-red-200 bg-red-50 p-3 rounded-xl">{err} <button onClick={()=>location.reload()} className="underline">Retry</button></div>}
      {!loading && data?.items?.length===0 && <p>No products found. Try different keywords or relax filters.</p>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {data?.items?.map((p:any)=>(
          <Link key={p.id} to={`/products/${p.id}`} className="card p-3 focus:ring-2 focus:ring-[#e85d3f]">
            <img src={p.images?.[0]?.url} alt={p.images?.[0]?.alt || p.name} className="w-full h-40 object-cover rounded-xl" loading="lazy" />
            <div className="font-medium mt-2">{p.name}</div>
            <div className="text-sm text-gray-500">{p.brand} · {p.category}</div>
            <div className="text-[#e85d3f] font-semibold">₹{p.price} {p.availability==="out_of_stock" && <span className="text-gray-500 text-xs">· Out of stock</span>}</div>
            {p.isSampleData && <div className="text-xs text-gray-400">Demo data</div>}
          </Link>
        ))}
      </div>
      {data?.totalPages>1 && (
        <div className="flex gap-2 mt-6">
          <button disabled={data.page<=1} onClick={()=>{params.set("page",String(data.page-1)); setParams(params);}} className="border rounded-full px-4 py-2 disabled:opacity-50">Previous</button>
          <span className="py-2 text-sm">Page {data.page} / {data.totalPages}</span>
          <button disabled={data.page>=data.totalPages} onClick={()=>{params.set("page",String(data.page+1)); setParams(params);}} className="border rounded-full px-4 py-2 disabled:opacity-50">Next</button>
        </div>
      )}
    </div>
  );
}
