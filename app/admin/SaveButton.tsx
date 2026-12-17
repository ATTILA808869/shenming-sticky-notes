"use client";

import { useFormStatus } from "react-dom";

/** Shows the admin that a save is under way, so a slow connection never looks like a dead button. */
export function SaveButton({ children = "儲存", className = "btn-primary w-fit" }: { children?: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" className={`${className} disabled:opacity-60`} disabled={pending} aria-live="polite">
    {pending ? "儲存中…" : children}
  </button>;
}
