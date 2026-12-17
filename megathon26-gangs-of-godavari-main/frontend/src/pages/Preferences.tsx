import { usePrefs } from "../store/preferences";

export default function Preferences() {
  const { prefs, setPrefs } = usePrefs();
  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold">Accessibility & Preferences</h1>
      <p className="text-sm text-gray-500">Combine preferences as needed. Product facts and checkout rules never change.</p>
      <div className="mt-6 space-y-4">
        <label className="flex items-center gap-2"><input type="checkbox" checked={prefs.visual} onChange={e=>setPrefs(p=>({...p, visual:e.target.checked}))}/> Visual / screen-reader optimized</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={prefs.hearing} onChange={e=>setPrefs(p=>({...p, hearing:e.target.checked}))}/> Hearing — show text alternatives</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={prefs.handMotor} onChange={e=>setPrefs(p=>({...p, handMotor:e.target.checked}))}/> Hand-motor — large controls, keyboard friendly</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={prefs.ageingFriendly} onChange={e=>setPrefs(p=>({...p, ageingFriendly:e.target.checked}))}/> Ageing-friendly — step-by-step guidance</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={prefs.simpleExplanations} onChange={e=>setPrefs(p=>({...p, simpleExplanations:e.target.checked}))}/> Simpler explanations</label>
        <label className="flex items-center gap-2">Text size
          <select value={prefs.textSize} onChange={e=>setPrefs(p=>({...p, textSize:e.target.value as any}))} className="border rounded-full px-3 py-1 ml-2">
            <option value="normal">Normal</option><option value="large">Large</option><option value="xlarge">Extra large</option>
          </select>
        </label>
        <label className="flex items-center gap-2">Language
          <select value={prefs.language} onChange={e=>setPrefs(p=>({...p, language:e.target.value as any}))} className="border rounded-full px-3 py-1 ml-2">
            <option value="en">English</option><option value="hi">Hindi</option><option value="te">Telugu</option>
          </select>
        </label>
      </div>
    </div>
  );
}
