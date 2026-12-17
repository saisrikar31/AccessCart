import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client";

export default function Compare() {
  const [params] = useSearchParams();
  const [ids, setIds] = useState(()=> params.get("ids")?.split(",").filter(Boolean) || ["p1","p6"]);
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(()=>{ if(ids.length>=2) api.compare(ids).then(setData).catch(e=>setErr(e.message)); },[ids.join(",")]);
  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold">Compare products</h1>
      <p className="text-sm text-gray-500">Comparison is only shown when you explicitly request it. Missing attributes are marked unavailable.</p>
      <div className="flex gap-2 mt-4">
        <input aria-label="Product IDs comma separated" value={ids.join(",")} onChange={e=>setIds(e.target.value.split(",").map(s=>s.trim()).filter(Boolean))} className="flex-1 border rounded-full px-4 py-2" placeholder="p1,p6" />
        <button onClick={()=>{ setErr(""); setData(null); api.compare(ids).then(setData).catch(e=>setErr(e.message)); }} className="btn-primary">Compare</button>
      </div>
      {err && <div role="alert" className="mt-4 text-red-600 text-sm">{err}</div>}
      {data && (
        <div className="mt-6 overflow-auto">
          <div className="flex gap-4 mb-4">
            {data.products.map((p:any)=><div key={p.id} className="card p-3 min-w-[160px]"><div className="font-medium">{p.name}</div><div className="text-sm text-gray-500">{p.brand}</div><div className="text-[#e85d3f] font-semibold">₹{p.price}</div></div>)}
          </div>
          <table className="w-full text-sm border-collapse">
            <thead><tr><th className="text-left border p-2">Attribute</th>{data.products.map((p:any)=><th key={p.id} className="border p-2">{p.name}</th>)}</tr></thead>
            <tbody>
              {data.comparison.attributes.map((row:any)=>(
                <tr key={row.attribute}><td className="border p-2 font-medium">{row.attribute}</td>
                  {row.values.map((v:any)=><td key={v.productId} className="border p-2">{v.missing ? <span className="text-gray-400">unavailable</span> : String(v.value)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
