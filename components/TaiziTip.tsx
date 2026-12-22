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

/** 三太子解說員：一句白話提示，可以整頁收起。 */
export function TaiziTip({ children }: { children: React.ReactNode }) {
  const [hidden, setHidden] = useHidden();
  if (hidden) return null;
  return <div className="taizi-tip" role="note">
    {/* eslint-disable-next-line @next/next/no-img-element -- tiny static mascot */}
    <img src="/images/print-guide-taizi.webp" alt="三太子" width={56} height={56} />
    <p className="taizi-bubble"><b>三太子小提醒</b>{children}</p>
    <button type="button" className="taizi-close" onClick={() => setHidden(true)} aria-label="收起三太子提示" title="收起三太子提示">×</button>
  </div>;
}

/** Brings the helper back after it was hidden. */
export function TaiziToggle() {
  const [hidden, setHidden] = useHidden();
  if (!hidden) return null;
  return <button type="button" className="taizi-show" onClick={() => setHidden(false)}>
    {/* eslint-disable-next-line @next/next/no-img-element -- tiny static mascot */}
    <img src="/images/print-guide-taizi.webp" alt="" width={24} height={24} />叫三太子回來解說
  </button>;
}
