"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { loginSchema } from "@/lib/validation/auth";
import { fieldErrorsFromZod } from "@/lib/validation/helpers";
import type { ActionState } from "@/components/ui/form-message";

export async function studentLoginAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please correct the highlighted fields.",
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }

  const rawCallback = (formData.get("callbackUrl") as string) || "/student";
  const callbackUrl = rawCallback.startsWith("/student")
    ? rawCallback
    : "/student";

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      loginType: "student",
      redirectTo: callbackUrl,
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        ok: false,
        message:
          error.type === "CredentialsSignin"
            ? "Invalid student email or password."
            : "We could not sign you in. Please try again.",
      };
    }
    throw error;
  }
}
