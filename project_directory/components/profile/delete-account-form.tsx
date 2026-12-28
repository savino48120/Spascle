"use client";

import { Trash2 } from "lucide-react";
import { useActionState, useState } from "react";
import { FormField } from "@/components/auth/form-field";
import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { INITIAL_AUTH_FORM_STATE } from "@/lib/auth/form-state";
import { DELETE_ACCOUNT_CONFIRMATION } from "@/lib/validations/profile";
import { deleteAccount } from "@/services/profile/actions";

/**
 * Permanent account deletion. The learner types the confirmation word
 * before the button enables; the server checks it again.
 */
export function DeleteAccountForm() {
  const [formState, deleteAccountAction, isPending] = useActionState(deleteAccount, INITIAL_AUTH_FORM_STATE);
  const [confirmationText, setConfirmationText] = useState("");
  const errorState = formState.status === "error" ? formState : undefined;

  return (
    <Card className="gap-4 border-error-border">
      <div className="flex flex-col gap-1">
        <h2 className="text-h4 text-foreground">Delete account</h2>
        <p className="text-body-sm text-foreground-secondary">
          This permanently removes your account, progress, XP, crystals, streak, quests and achievements. It can&apos;t be undone.
          Lessons stay free to use as a guest.
        </p>
      </div>
      <form action={deleteAccountAction} className="flex flex-col gap-4" noValidate>
        <FormMessage formState={formState} />
        <FormField
          name="confirmation"
          label={`Type ${DELETE_ACCOUNT_CONFIRMATION} to confirm`}
          autoComplete="off"
          spellCheck={false}
          value={confirmationText}
          onChange={(changeEvent) => setConfirmationText(changeEvent.target.value)}
          errors={errorState?.fieldErrors?.confirmation}
        />
        <Button
          type="submit"
          variant="destructive"
          className="sm:w-56"
          disabled={confirmationText !== DELETE_ACCOUNT_CONFIRMATION}
          isLoading={isPending}
        >
          {!isPending && <Trash2 aria-hidden />}
          {isPending ? "Deleting…" : "Delete my account"}
        </Button>
      </form>
    </Card>
  );
}
