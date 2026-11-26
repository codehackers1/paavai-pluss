"use client";

import { useActionState } from "react";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage, type ActionState } from "@/components/ui/form-message";
import { announcementPriorityValues } from "@/lib/validation/announcement";
import type { FormAction } from "@/lib/admin/form";

export interface AnnouncementFormValues {
  id?: string;
  title: string;
  body: string;
  priority: string;
  publishedAt: string;
  expiresAt: string;
}

const initialState: ActionState = { ok: false };

function humanise(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

export function AnnouncementForm({
  action,
  values,
  submitLabel,
}: {
  action: FormAction;
  values: AnnouncementFormValues;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  const error = (name: string) => state.fieldErrors?.[name]?.[0];

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}

      <Field label="Title" htmlFor="title" required error={error("title")}>
        <Input id="title" name="title" defaultValue={values.title} required />
      </Field>

      <Field label="Body" htmlFor="body" required error={error("body")}>
        <Textarea id="body" name="body" rows={10} defaultValue={values.body} required />
      </Field>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Priority" htmlFor="priority" required error={error("priority")}>
          <Select id="priority" name="priority" defaultValue={values.priority}>
            {announcementPriorityValues.map((value) => (
              <option key={value} value={value}>
                {humanise(value)}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Publish at"
          htmlFor="publishedAt"
          hint="Optional. Blank means publish immediately when set live."
          error={error("publishedAt")}
        >
          <Input
            id="publishedAt"
            name="publishedAt"
            type="datetime-local"
            defaultValue={values.publishedAt}
          />
        </Field>
        <Field
          label="Expires at"
          htmlFor="expiresAt"
          hint="Optional. Hides the announcement after this time."
          error={error("expiresAt")}
        >
          <Input
            id="expiresAt"
            name="expiresAt"
            type="datetime-local"
            defaultValue={values.expiresAt}
          />
        </Field>
      </div>

      <FormMessage state={state} />

      <SubmitButton pendingLabel="Saving…">{submitLabel}</SubmitButton>
    </form>
  );
}
