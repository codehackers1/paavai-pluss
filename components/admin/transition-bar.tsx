import type { ButtonVariant } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";

export interface Transition {
  value: string;
  label: string;
  variant?: ButtonVariant;
  /** When present, the button asks for confirmation before submitting. */
  confirm?: string;
}

/**
 * Renders a row of lifecycle buttons. Each button posts a single transition
 * value to the same server action, which re-checks permissions and validity.
 */
export function TransitionBar({
  action,
  id,
  fieldName,
  transitions,
}: {
  action: (formData: FormData) => Promise<void>;
  id: string;
  fieldName: string;
  transitions: Transition[];
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {transitions.map((transition) => (
        <form key={transition.value} action={action}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name={fieldName} value={transition.value} />
          {transition.confirm ? (
            <ConfirmSubmit
              confirmText={transition.confirm}
              variant={transition.variant ?? "danger"}
            >
              {transition.label}
            </ConfirmSubmit>
          ) : (
            <SubmitButton variant={transition.variant ?? "secondary"} size="sm" pendingLabel="Working…">
              {transition.label}
            </SubmitButton>
          )}
        </form>
      ))}
    </div>
  );
}
