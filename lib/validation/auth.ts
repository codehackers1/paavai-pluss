import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Enter a valid email address.").max(254),
  password: z.string().min(1, "Enter your password.").max(256),
  totp: z
    .string()
    .trim()
    .regex(/^$|^\d{6,8}$/, "Enter the 6-digit code from your authenticator app.")
    .optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;