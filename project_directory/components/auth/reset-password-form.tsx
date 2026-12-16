"use client";

import { useActionState } from "react";
import { INITIAL_AUTH_FORM_STATE } from "@/lib/auth/form-state";
import { PASSWORD_MIN_LENGTH } from "@/lib/validations/auth";
import { updatePassword } from "@/services/auth/actions";
import { FormField } from "./form-field";
import { FormMessage } from "./form-message";
import { SubmitButton } from "./submit-button";

/** Sets a new password after following a recovery link. */
export function ResetPasswordForm() {
  const [formState, updatePasswordAction] = useActionState(updatePassword, INITIAL_AUTH_FORM_STATE);
  const errorState = formState.status === "error" ? formState : undefined;

  return (
    <form action={updatePasswordAction} className="flex flex-col gap-5" noValidate>
      <FormMessage formState={formState} />
      <FormField
        name="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN_LENGTH}
        hint={`At least ${PASSWORD_MIN_LENGTH} characters, with a letter and a number.`}
        errors={errorState?.fieldErrors?.password}
      />
      <FormField
        name="confirmPassword"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        required
        errors={errorState?.fieldErrors?.confirmPassword}
      />
      <SubmitButton pendingLabel="Saving…">Save new password</SubmitButton>
    </form>
  );
}
