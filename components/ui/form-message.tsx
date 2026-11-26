import { cn } from "@/lib/utils";

export interface ActionState {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
}

/** Inline feedback for a submitted form, including unmapped form-level errors. */
export function FormMessage({
  state,
  className,
}: {
  state: ActionState | null;
  className?: string;
}) {
  if (!state?.message) return null;
  const tone = state.ok
    ? "border-black bg-[#b7c6c2] text-black"
    : "border-black bg-[#ff5f57] text-black";
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={cn(
        "rounded-xl border-2 px-3 py-2 text-sm font-medium",
        tone,
        className,
      )}
    >
      {state.message}
    </p>
  );
}
