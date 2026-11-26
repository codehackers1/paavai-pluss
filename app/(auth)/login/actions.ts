"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { loginSchema } from "@/lib/validation/auth";
import { fieldErrorsFromZod } from "@/lib/validation/helpers";
import type { ActionState } from "@/components/ui/form-message";

export async function loginAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    totp: formData.get("totp") ?? undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please correct the highlighted fields.",
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }

  const callbackUrl = (formData.get("callbackUrl") as string) || "/admin";

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      totp: parsed.data.totp ?? "",
      redirectTo: callbackUrl,
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof AuthError) {
      // Uniform message: never disclose whether the account exists.
      return {
        ok: false,
        message:
          error.type === "CredentialsSignin"
            ? "Invalid email, password, or authentication code."
            : "We could not sign you in. Please try again.",
      };
    }
    // NEXT_REDIRECT (successful sign-in) propagates by design.
    throw error;
  }
}
