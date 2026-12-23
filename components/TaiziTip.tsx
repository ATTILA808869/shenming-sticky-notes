"use client";

import { useEffect, useState } from "react";

const key = "print-taizi-hidden";
const event = "print-taizi-toggle";

/** Whether the customer chose to hide the helper; shared by every tip on the page. */
function useHidden() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const read = () => setHidden(localStorage.getItem(key) === "1");
    read();
    window.addEventListener(event, read);
    return () => window.removeEventListener(event, read);
  }, []);
  const set = (v: boolean) => {
    if (v) localStorage.setItem(key, "1"); else localStorage.removeItem(key);
    window.dispatchEvent(new Event(event));
  };
  return [hidden, set] as const;
}

const full = "/images/print-guide-taizi-full.webp";

/** 太子爺解說員：全身站在對話框旁邊說一句白話提示，可以整頁收起。 */
export function TaiziTip({ children, side = "left", title = "太子爺小叮嚀" }: { children: React.ReactNode; side?: "left" | "right"; title?: string }) {
  const [hidden, setHidden] = useHidden();
  if (hidden) return null;
  return <div className={`taizi taizi-${side}`} role="note">
    {/* eslint-disable-next-line @next/next/no-img-element -- small static mascot */}
    <img className="taizi-figure" src={full} alt="太子爺" width={239} height={400} />
    <div className="taizi-say">
      <p className="taizi-title">{title}</p>
      <div className="taizi-text">{children}</div>
      <button type="button" className="taizi-close" onClick={() => setHidden(true)} aria-label="收起太子爺解說" title="收起太子爺解說">×</button>
    </div>
  </div>;
}

/** 頁面最上面的開場：太子爺自我介紹，帶客人看一遍流程。 */
export function TaiziIntro({ steps }: { steps: string[] }) {
  const [hidden, setHidden] = useHidden();
  if (hidden) return <TaiziToggle />;
  return <div className="taizi taizi-intro" role="note">
    {/* eslint-disable-next-line @next/next/no-img-element -- small static mascot */}
    <img className="taizi-figure" src={full} alt="太子爺" width={239} height={400} />
    <div className="taizi-say">
      <p className="taizi-title">太子爺來帶路！</p>
      <div className="taizi-text">
        <p>做名片不難，跟著我走 {steps.length} 步就好：</p>
        <ol className="taizi-steps">{steps.map((t, i) => <li key={t}><span>{i + 1}</span>{t}</li>)}</ol>
      </div>
      <button type="button" className="taizi-close" onClick={() => setHidden(true)} aria-label="收起太子爺解說" title="收起太子爺解說">×</button>
    </div>
  </div>;
}

/** Brings the helper back after it was hidden. */
export function TaiziToggle() {
  const [hidden, setHidden] = useHidden();
  if (!hidden) return null;
  return <button type="button" className="taizi-show" onClick={() => setHidden(false)}>
    {/* eslint-disable-next-line @next/next/no-img-element -- tiny static mascot */}
    <img src="/images/print-guide-taizi.webp" alt="" width={28} height={28} />叫太子爺回來解說
  </button>;
}
