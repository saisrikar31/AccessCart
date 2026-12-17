import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { usePrefs } from "../store/preferences";

export default function Cart() {
  const { cartSessionId, setCartSessionId } = usePrefs();
  const [preview, setPreview] = useState<any>(null);
  const [, setCart] = useState<any>(null);
  const [err, setErr] = useState("");
  const [order, setOrder] = useState<any>(null);

  async function load() {
    if (!cartSessionId) return;
    try { const c = await api.getCart(cartSessionId); setCart(c.cart); const p = await api.cartPreview(cartSessionId); setPreview(p.preview); } catch(e:any){ setErr(e.message); }
  }
  useEffect(()=>{ load(); },[cartSessionId]);

  if (!cartSessionId) return <div className="max-w-3xl mx-auto p-6"><p>Your cart is empty.</p><Link to="/catalogue" className="underline">Browse catalogue</Link></div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold">Shopping cart</h1>
      {err && <div role="alert" className="text-sm text-red-600 mt-2">{err}</div>}
      {preview && (
        <>
          <ul className="mt-4 space-y-2">
            {preview.lines.map((l:any)=>(
              <li key={l.itemId} className="border rounded-xl p-3 flex justify-between items-center">
                <div><div className="font-medium">{l.name}</div><div className="text-sm text-gray-500">₹{l.unitPrice} × {l.quantity} = ₹{l.lineTotal}</div></div>
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      try {
                        await api.updateCartItem(cartSessionId, l.itemId, Math.max(1, l.quantity - 1));
                        load();
                      } catch (e: any) {
                        setErr(e.message);
                      }
                    }}
                    className="border rounded-full w-9 h-9 flex items-center justify-center hover:bg-slate-100"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await api.updateCartItem(cartSessionId, l.itemId, l.quantity + 1);
                        load();
                      } catch (e: any) {
                        setErr(e.message);
                      }
                    }}
                    className="border rounded-full w-9 h-9 flex items-center justify-center hover:bg-slate-100"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await api.removeCartItem(cartSessionId, l.itemId);
                        load();
                      } catch (e: any) {
                        setErr(e.message);
                      }
                    }}
                    className="text-sm text-red-600 hover:underline px-2"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 border rounded-xl p-4">
            <div className="font-semibold">Subtotal: ₹{preview.subtotal} {preview.currency}</div>
            {preview.warnings?.length>0 && <div className="text-sm text-red-600 mt-2">{preview.warnings.join("; ")}</div>}
            <p className="text-xs text-gray-500 mt-1">Totals are calculated on the server. Review before confirming.</p>
          </div>
          <button
            onClick={async()=>{
              try { const res = await api.simulateOrder({ sessionId: cartSessionId, confirm: true }); setOrder(res); setCartSessionId(null); } catch(e:any){ setErr(e.message); }
            }}
            className="btn-primary mt-4 min-h-[44px]">Confirm simulated order</button>
          {order && <div className="mt-4 border border-green-200 bg-green-50 rounded-xl p-4"><div className="font-semibold">Simulated order {order.orderId}</div><p className="text-sm">{order.message}</p></div>}
        </>
      )}
    </div>
  );
}
