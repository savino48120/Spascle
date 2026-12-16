"use client";

import { useActionState } from "react";
import { INITIAL_AUTH_FORM_STATE } from "@/lib/auth/form-state";
import { PASSWORD_MIN_LENGTH } from "@/lib/validations/auth";
import { signUp } from "@/services/auth/actions";
import { FormField } from "./form-field";
import { FormMessage } from "./form-message";
import { SubmitButton } from "./submit-button";

/** Account sign-up. Sends the browser's time zone so streaks follow the learner's own days. */
export function SignUpForm() {
  const [formState, signUpAction] = useActionState(signUp, INITIAL_AUTH_FORM_STATE);
  const errorState = formState.status === "error" ? formState : undefined;

  if (formState.status === "success") return <FormMessage formState={formState} />;

  function submitWithTimeZone(formData: FormData) {
    formData.set("timeZone", Intl.DateTimeFormat().resolvedOptions().timeZone);
    signUpAction(formData);
  }

  return (
    <form action={submitWithTimeZone} className="flex flex-col gap-5" noValidate>
      <FormMessage formState={formState} />
      <FormField
        name="displayName"
        label="Display name"
        autoComplete="nickname"
        required
        minLength={2}
        maxLength={32}
        hint="Shown on your journey. 2 to 32 characters."
        defaultValue={errorState?.fields?.displayName}
        errors={errorState?.fieldErrors?.displayName}
      />
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        defaultValue={errorState?.fields?.email}
        errors={errorState?.fieldErrors?.email}
      />
      <FormField
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN_LENGTH}
        hint={`At least ${PASSWORD_MIN_LENGTH} characters, with a letter and a number.`}
        errors={errorState?.fieldErrors?.password}
      />
      <SubmitButton pendingLabel="Creating account…">Create account</SubmitButton>
    </form>
  );
}
