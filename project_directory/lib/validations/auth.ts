import { z } from "zod";

/**
 * Auth form schemas, shared by the forms (field hints) and the Server Actions
 * (authoritative validation). Password rules match supabase/config.jsonc.
 */

export const PASSWORD_MIN_LENGTH = 8;

const emailField = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")).pipe(z.string().max(254));

const newPasswordField = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
  .max(72, "Use 72 characters or fewer.")
  .regex(/[a-z]/i, "Include at least one letter.")
  .regex(/\d/, "Include at least one number.");

export const signUpSchema = z.object({
  displayName: z.string().trim().min(2, "Use at least 2 characters.").max(32, "Use 32 characters or fewer."),
  email: emailField,
  password: newPasswordField,
  timeZone: z.string().max(64).optional(),
});

export const signInSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password.").max(72),
});

export const emailOnlySchema = z.object({ email: emailField });

export const resetPasswordSchema = z
  .object({ password: newPasswordField, confirmPassword: z.string() })
  .refine((formValues) => formValues.password === formValues.confirmPassword, {
    message: "The passwords don't match.",
    path: ["confirmPassword"],
  });

/** Email link types `/auth/confirm` accepts (Supabase `EmailOtpType`). */
export const emailOtpTypeSchema = z.enum(["email", "recovery", "signup", "magiclink", "email_change", "invite"]);
