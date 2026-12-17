"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, CircleAlert } from "lucide-react";

/** A short "已儲存" line beside the form that was just saved; errors stay until the next save. */
export function SaveNotice({ message, ok }: { message: string; ok: boolean }) {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    if (!ok) return;
    const id = window.setTimeout(() => setShown(false), 6000);
    return () => clearTimeout(id);
  }, [ok]);
  if (!shown) return null;
  return <p role={ok ? "status" : "alert"}
    className={`flex items-start gap-1.5 rounded-md px-3 py-2 text-sm font-semibold ${ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
    {ok ? <CheckCircle2 size={17} aria-hidden="true" className="mt-0.5 shrink-0" /> : <CircleAlert size={17} aria-hidden="true" className="mt-0.5 shrink-0" />}
    <span>{message}</span>
  </p>;
}
