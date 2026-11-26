"use client";

import { useActionState, useState } from "react";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage, type ActionState } from "@/components/ui/form-message";
import { pollResultsVisibilityValues } from "@/lib/validation/poll";
import type { FormAction } from "@/lib/admin/form";

export interface PollFormOption {
  label: string;
  description: string;
}

export interface PollFormValues {
  id?: string;
  title: string;
  description: string;
  opensAt: string;
  closesAt: string;
  allowMultiple: boolean;
  maxSelections: string;
  resultsVisibility: string;
  options: PollFormOption[];
  hasBallots: boolean;
}

const initialState: ActionState = { ok: false };

function humanise(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export function PollForm({
  action,
  values,
  submitLabel,
}: {
  action: FormAction;
  values: PollFormValues;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  const error = (name: string) => state.fieldErrors?.[name]?.[0];

  const [options, setOptions] = useState<PollFormOption[]>(values.options);
  const [allowMultiple, setAllowMultiple] = useState(values.allowMultiple);

  function updateOption(index: number, patch: Partial<PollFormOption>) {
    setOptions((previous) =>
      previous.map((option, position) =>
        position === index ? { ...option, ...patch } : option,
      ),
    );
  }

  function addOption() {
    setOptions((previous) =>
      previous.length >= 20
        ? previous
        : [...previous, { label: "", description: "" }],
    );
  }

  function removeOption(index: number) {
    setOptions((previous) =>
      previous.length <= 2 ? previous : previous.filter((_, i) => i !== index),
    );
  }

  const structuralEdits = !values.hasBallots;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}
      <input type="hidden" name="options" value={JSON.stringify(options)} />

      <Field label="Question" htmlFor="title" required error={error("title")}>
        <Input id="title" name="title" defaultValue={values.title} required />
      </Field>

      <Field
        label="Description"
        htmlFor="description"
        required
        hint="Explain what is being decided and any context visitors need."
        error={error("description")}
      >
        <Textarea
          id="description"
          name="description"
          rows={5}
          defaultValue={values.description}
          required
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Opens at" htmlFor="opensAt" required error={error("opensAt")}>
          <Input
            id="opensAt"
            name="opensAt"
            type="datetime-local"
            defaultValue={values.opensAt}
            required
          />
        </Field>
        <Field label="Closes at" htmlFor="closesAt" required error={error("closesAt")}>
          <Input
            id="closesAt"
            name="closesAt"
            type="datetime-local"
            defaultValue={values.closesAt}
            required
          />
        </Field>
      </div>

      <fieldset className="space-y-4 rounded-2xl border-2 border-black bg-white px-4 py-4">
        <legend className="px-1 text-xs font-extrabold uppercase tracking-[0.12em] text-black">
          Options
        </legend>
        {!structuralEdits ? (
          <p className="text-xs text-ink-muted">
            Ballots have already been cast, so options cannot be added, removed or
            reordered. Only the wording and timing can change.
          </p>
        ) : null}
        <div className="space-y-3">
          {options.map((option, index) => (
            <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <Input
                aria-label={`Option ${index + 1} label`}
                placeholder={`Option ${index + 1}`}
                value={option.label}
                disabled={!structuralEdits}
                onChange={(event) => updateOption(index, { label: event.target.value })}
              />
              <Input
                aria-label={`Option ${index + 1} description`}
                placeholder="Optional description"
                value={option.description}
                disabled={!structuralEdits}
                onChange={(event) =>
                  updateOption(index, { description: event.target.value })
                }
              />
              {structuralEdits ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeOption(index)}
                  disabled={options.length <= 2}
                >
                  Remove
                </Button>
              ) : (
                <span className="self-center text-xs text-ink-muted">—</span>
              )}
            </div>
          ))}
        </div>
        {error("options") ? (
          <p role="alert" className="text-xs font-bold text-[#b91c1c]">
            {error("options")}
          </p>
        ) : null}
        {structuralEdits ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={addOption}
            disabled={options.length >= 20}
          >
            Add option
          </Button>
        ) : null}
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-1">
        <Field
          label="Results visibility"
          htmlFor="resultsVisibility"
          required
          hint="Every visitor is eligible to vote; visibility controls when results are shown."
          error={error("resultsVisibility")}
        >
          <Select
            id="resultsVisibility"
            name="resultsVisibility"
            defaultValue={values.resultsVisibility}
          >
            {pollResultsVisibilityValues.map((value) => (
              <option key={value} value={value}>
                {humanise(value)}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <fieldset className="space-y-3 rounded-2xl border-2 border-black bg-white px-4 py-4">
        <legend className="px-1 text-xs font-extrabold uppercase tracking-[0.12em] text-black">
          Selection
        </legend>
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            name="allowMultiple"
            checked={allowMultiple}
            onChange={(event) => setAllowMultiple(event.target.checked)}
            className="size-4 accent-[#171e19]"
          />
          Allow more than one selection
        </label>
        {allowMultiple ? (
          <Field
            label="Maximum selections"
            htmlFor="maxSelections"
            error={error("maxSelections")}
          >
            <Input
              id="maxSelections"
              name="maxSelections"
              type="number"
              min={2}
              max={options.length}
              step={1}
              defaultValue={values.maxSelections}
            />
          </Field>
        ) : null}
      </fieldset>

      <FormMessage state={state} />

      <SubmitButton pendingLabel="Saving…">{submitLabel}</SubmitButton>
    </form>
  );
}