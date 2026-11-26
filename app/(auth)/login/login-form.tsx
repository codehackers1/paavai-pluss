"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction } from "@/app/(auth)/login/actions";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormMessage, type ActionState } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";

const initialState: ActionState = { ok: false };

export function LoginForm({
  callbackUrl,
}: {
  callbackUrl?: string;
}) {
  const [state, formAction] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <div>
        <p className="type-eyebrow">Authorized access</p>
        <h1 className="type-title mt-1">Sign in</h1>
        <p className="mt-2 text-sm font-medium text-ink-muted">
          Use your college email address.
        </p>
      </div>

      <input type="hidden" name="callbackUrl" value={callbackUrl ?? "/admin"} />

      <Field
        label="College email"
        htmlFor="email"
        required
        error={state.fieldErrors?.email?.[0]}
      >
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          aria-invalid={Boolean(state.fieldErrors?.email)}
        />
      </Field>

      <Field
        label="Password"
        htmlFor="password"
        required
        error={state.fieldErrors?.password?.[0]}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(state.fieldErrors?.password)}
        />
      </Field>

      <Field
        label="Authenticator code"
        htmlFor="totp"
        hint="Only required if you have enabled two-step verification."
        error={state.fieldErrors?.totp?.[0]}
      >
        <Input
          id="totp"
          name="totp"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="one-time-code"
          maxLength={8}
          placeholder="123456"
        />
      </Field>

      <FormMessage state={state.ok ? null : state} />

      <SubmitButton className="w-full" pendingLabel="Signing in…">
        Sign in
      </SubmitButton>

      <p className="text-sm font-medium text-ink-muted">
        Looking for the student portal? Use{" "}
        <Link href="/student/login" className="font-extrabold text-black underline underline-offset-4">
          student sign in
        </Link>
        . Anonymous browsing, reacting and voting still need no account.
      </p>
    </form>
  );
}
