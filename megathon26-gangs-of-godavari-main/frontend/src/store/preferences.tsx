import React, { createContext, useContext, useState } from "react";

type Prefs = {
  language: "en"|"hi"|"te";
  textSize: "normal"|"large"|"xlarge";
  simpleExplanations: boolean;
  visual: boolean; hearing: boolean; handMotor: boolean; ageingFriendly: boolean;
};
const defaults: Prefs = { language:"en", textSize:"normal", simpleExplanations:false, visual:false, hearing:false, handMotor:false, ageingFriendly:false };

const Ctx = createContext<{ prefs:Prefs; setPrefs: React.Dispatch<React.SetStateAction<Prefs>>; cartSessionId: string | null; setCartSessionId: (s:string|null)=>void }>(null as any);
export const usePrefs = () => useContext(Ctx);

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(()=> {
    try { return { ...defaults, ...JSON.parse(localStorage.getItem("ac_prefs")||"{}") }; } catch { return defaults; }
  });
  const [cartSessionId, setCartSessionId] = useState<string|null>(()=> localStorage.getItem("ac_cart") || null);
  React.useEffect(()=> localStorage.setItem("ac_prefs", JSON.stringify(prefs)), [prefs]);
  React.useEffect(()=> { if (cartSessionId) localStorage.setItem("ac_cart", cartSessionId); }, [cartSessionId]);
  return <Ctx.Provider value={{ prefs, setPrefs, cartSessionId, setCartSessionId }}>{children}</Ctx.Provider>;
}
