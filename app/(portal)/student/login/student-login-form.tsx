"use client";

import { useActionState } from "react";
import Link from "next/link";
import { studentLoginAction } from "@/app/(portal)/student/login/actions";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormMessage, type ActionState } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";

const initialState: ActionState = { ok: false };

export function StudentLoginForm({
  callbackUrl,
}: {
  callbackUrl?: string;
}) {
  const [state, formAction] = useActionState(studentLoginAction, initialState);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="callbackUrl" value={callbackUrl ?? "/student"} />

      <Field
        label="Student email"
        htmlFor="student-email"
        required
        error={state.fieldErrors?.email?.[0]}
      >
        <Input
          id="student-email"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="you@paavai.edu.in"
          required
          aria-invalid={Boolean(state.fieldErrors?.email)}
        />
      </Field>

      <Field
        label="Password"
        htmlFor="student-password"
        required
        error={state.fieldErrors?.password?.[0]}
      >
        <Input
          id="student-password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••••••"
          required
          aria-invalid={Boolean(state.fieldErrors?.password)}
        />
      </Field>

      <FormMessage state={state.ok ? null : state} />

      <SubmitButton className="w-full" pendingLabel="Opening your portal…">
        Sign in as student
      </SubmitButton>

      <p className="text-center text-xs font-medium text-ink-muted">
        Administrator?{" "}
        <Link href="/login" className="font-extrabold text-black underline underline-offset-4">
          Use the admin sign in
        </Link>
      </p>
    </form>
  );
}
