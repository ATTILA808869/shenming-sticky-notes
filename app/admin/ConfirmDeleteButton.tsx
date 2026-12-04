"use client";

import { Trash2 } from "lucide-react";
import { useFormStatus } from "react-dom";

export function ConfirmDeleteButton({ action, name, label = "刪除", description, iconOnly = false, disabled = false }: {
  action: (form: FormData) => void | Promise<void>;
  name: string;
  label?: string;
  description?: string;
  iconOnly?: boolean;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" formAction={action} formNoValidate disabled={disabled || pending}
      className={iconOnly
        ? "grid h-9 w-9 place-items-center rounded border border-orange-100 text-temple-red hover:bg-orange-50 disabled:opacity-50"
        : "btn-secondary w-fit text-temple-red disabled:opacity-50"}
      aria-label={`${label} ${name}`} title={label}
      onClick={event => {
        if (!window.confirm(description ?? `確定刪除「${name}」？此操作無法復原。`)) event.preventDefault();
      }}>
      <Trash2 size={16} aria-hidden="true" />
      {!iconOnly && (pending ? "處理中…" : label)}
    </button>
  );
}
