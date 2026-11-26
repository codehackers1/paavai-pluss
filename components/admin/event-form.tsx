"use client";

import { useActionState } from "react";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage, type ActionState } from "@/components/ui/form-message";
import { eventCategoryValues } from "@/lib/validation/event";
import type { FormAction } from "@/lib/admin/form";

export interface EventFormValues {
  id?: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  location: string;
  startsAt: string;
  endsAt: string;
  allowInterest: boolean;
  capacity: string;
  imageUrl: string;
  scheduledFor: string;
}

const initialState: ActionState = { ok: false };

function humanise(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

export function EventForm({
  action,
  values,
  submitLabel,
}: {
  action: FormAction;
  values: EventFormValues;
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

      <Field
        label="Summary"
        htmlFor="summary"
        required
        hint="One or two sentences shown in listings."
        error={error("summary")}
      >
        <Textarea id="summary" name="summary" rows={2} defaultValue={values.summary} required />
      </Field>

      <Field label="Description" htmlFor="description" required error={error("description")}>
        <Textarea
          id="description"
          name="description"
          rows={8}
          defaultValue={values.description}
          required
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Category" htmlFor="category" required error={error("category")}>
          <Select id="category" name="category" defaultValue={values.category}>
            {eventCategoryValues.map((value) => (
              <option key={value} value={value}>
                {humanise(value)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Location" htmlFor="location" required error={error("location")}>
          <Input id="location" name="location" defaultValue={values.location} required />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Starts at" htmlFor="startsAt" required error={error("startsAt")}>
          <Input
            id="startsAt"
            name="startsAt"
            type="datetime-local"
            defaultValue={values.startsAt}
            required
          />
        </Field>
        <Field label="Ends at" htmlFor="endsAt" required error={error("endsAt")}>
          <Input
            id="endsAt"
            name="endsAt"
            type="datetime-local"
            defaultValue={values.endsAt}
            required
          />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Capacity"
          htmlFor="capacity"
          hint="Optional. Leave blank for unlimited expression of interest."
          error={error("capacity")}
        >
          <Input
            id="capacity"
            name="capacity"
            type="number"
            min={1}
            step={1}
            defaultValue={values.capacity}
          />
        </Field>
        <Field
          label="Image URL"
          htmlFor="imageUrl"
          hint="Optional. Must be an absolute https URL."
          error={error("imageUrl")}
        >
          <Input id="imageUrl" name="imageUrl" type="url" defaultValue={values.imageUrl} />
        </Field>
      </div>

      <fieldset className="space-y-3 rounded-2xl border-2 border-black bg-white px-4 py-4">
        <legend className="px-1 text-xs font-extrabold uppercase tracking-[0.12em] text-black">
          Publication
        </legend>
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="allowInterest"
            defaultChecked={values.allowInterest}
            className="mt-0.5 size-4 accent-[#171e19]"
          />
          <span>
            <span className="font-medium">Accept expressions of interest</span>
            <span className="mt-0.5 block text-xs text-ink-muted">
              Students can register interest. This is not a confirmed registration.
            </span>
          </span>
        </label>
        <Field
          label="Schedule publication for"
          htmlFor="scheduledFor"
          hint="Optional. When set, the event is created as scheduled and publishes automatically at this time."
          error={error("scheduledFor")}
        >
          <Input
            id="scheduledFor"
            name="scheduledFor"
            type="datetime-local"
            defaultValue={values.scheduledFor}
          />
        </Field>
      </fieldset>

      <FormMessage state={state} />

      <div className="flex items-center gap-3">
        <SubmitButton pendingLabel="Saving…">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
