"use client";

import { useActionState } from "react";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage, type ActionState } from "@/components/ui/form-message";
import type { FormAction } from "@/lib/admin/form";

export interface SettingsField {
  key: string;
  label: string;
  hint?: string;
  kind: "text" | "number" | "boolean" | "select";
  options?: Array<{ value: string; label: string }>;
  value: string;
  checked?: boolean;
}

const initialState: ActionState = { ok: false };

export function SettingsForm({
  action,
  fields,
}: {
  action: FormAction;
  fields: SettingsField[];
}) {
  const [state, formAction] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-6" noValidate>
      {fields.map((field) => {
        if (field.kind === "boolean") {
          return (
            <label
              key={field.key}
              className="flex items-start gap-3 rounded-xl border-2 border-black bg-white px-4 py-3 text-sm"
            >
              <input
                type="checkbox"
                name={field.key}
                defaultChecked={field.checked}
                className="mt-0.5 size-4 accent-[#171e19]"
              />
              <span>
                <span className="font-medium">{field.label}</span>
                {field.hint ? (
                  <span className="mt-0.5 block text-xs text-ink-muted">{field.hint}</span>
                ) : null}
              </span>
            </label>
          );
        }

        return (
          <Field
            key={field.key}
            label={field.label}
            htmlFor={field.key}
            hint={field.hint}
            error={state.fieldErrors?.[field.key]?.[0]}
          >
            {field.kind === "select" ? (
              <Select id={field.key} name={field.key} defaultValue={field.value}>
                {(field.options ?? []).map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            ) : (
              <Input
                id={field.key}
                name={field.key}
                type={field.kind === "number" ? "number" : "text"}
                defaultValue={field.value}
                min={field.kind === "number" ? 1 : undefined}
              />
            )}
          </Field>
        );
      })}

      <FormMessage state={state} />

      <SubmitButton pendingLabel="Saving…">Save settings</SubmitButton>
    </form>
  );
}
