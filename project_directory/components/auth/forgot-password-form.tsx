"use client";

import { useActionState } from "react";
import { INITIAL_AUTH_FORM_STATE } from "@/lib/auth/form-state";
import { requestPasswordReset } from "@/services/auth/actions";
import { FormField } from "./form-field";
import { FormMessage } from "./form-message";
import { SubmitButton } from "./submit-button";

/** Requests a password-reset email. */
export function ForgotPasswordForm() {
  const [formState, requestResetAction] = useActionState(requestPasswordReset, INITIAL_AUTH_FORM_STATE);
  const errorState = formState.status === "error" ? formState : undefined;

  if (formState.status === "success") return <FormMessage formState={formState} />;

  return (
    <form action={requestResetAction} className="flex flex-col gap-5" noValidate>
      <FormMessage formState={formState} />
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        defaultValue={errorState?.fields?.email}
        errors={errorState?.fieldErrors?.email}
      />
      <SubmitButton pendingLabel="Sending link…">Send reset link</SubmitButton>
    </form>
  );
}
