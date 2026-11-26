"use client";

import { useFormStatus } from "react-dom";
import {
  buttonClasses,
  type ButtonSize,
  type ButtonVariant,
} from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/**
 * A submit button for destructive/irreversible actions. It asks for
 * confirmation client-side and reflects the enclosing form's pending state.
 * The confirmation is a UX guard only — authorization and state transitions are
 * always re-checked on the server.
 */
export function ConfirmSubmit({
  children,
  confirmText,
  pendingLabel = "Working…",
  variant = "danger",
  size = "sm",
  className,
}: {
  children: React.ReactNode;
  confirmText: string;
  pendingLabel?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      onClick={(event) => {
        if (!window.confirm(confirmText)) event.preventDefault();
      }}
      className={buttonClasses({ variant, size, className })}
    >
      {pending ? <Spinner className="size-3.5" /> : null}
      {pending ? pendingLabel : children}
    </button>
  );
}
