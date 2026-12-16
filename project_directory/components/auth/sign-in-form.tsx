"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { INITIAL_AUTH_FORM_STATE } from "@/lib/auth/form-state";
import { ROUTES } from "@/lib/constants/routes";
import { sendMagicLink, signInWithPassword } from "@/services/auth/actions";
import { FormField } from "./form-field";
import { FormMessage } from "./form-message";
import { SubmitButton } from "./submit-button";

/**
 * Sign in with a password or an emailed one-time link.
 *
 * @param nextPath - Where to go after signing in; re-checked on the server.
 */
export function SignInForm({ nextPath }: { nextPath?: string }) {
  const [passwordState, signInAction] = useActionState(signInWithPassword, INITIAL_AUTH_FORM_STATE);
  const [magicLinkState, magicLinkAction] = useActionState(sendMagicLink, INITIAL_AUTH_FORM_STATE);
  const passwordErrors = passwordState.status === "error" ? passwordState : undefined;
  const magicLinkErrors = magicLinkState.status === "error" ? magicLinkState : undefined;

  return (
    <Tabs defaultValue="password" className="flex flex-col gap-6">
      <TabsList className="w-full">
        <TabsTrigger value="password" className="flex-1">
          Password
        </TabsTrigger>
        <TabsTrigger value="magic-link" className="flex-1">
          Email me a link
        </TabsTrigger>
      </TabsList>

      <TabsContent value="password">
        <form action={signInAction} className="flex flex-col gap-5" noValidate>
          <FormMessage formState={passwordState} />
          {nextPath && <input type="hidden" name="next" value={nextPath} />}
          <FormField
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            required
            defaultValue={passwordErrors?.fields?.email}
            errors={passwordErrors?.fieldErrors?.email}
          />
          <FormField
            name="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            errors={passwordErrors?.fieldErrors?.password}
          />
          <Link href={ROUTES.forgotPassword} className="-mt-2 self-end text-body-sm text-primary-emphasis hover:underline">
            Forgot your password?
          </Link>
          <SubmitButton pendingLabel="Signing in…">Sign in</SubmitButton>
        </form>
      </TabsContent>

      <TabsContent value="magic-link">
        <form action={magicLinkAction} className="flex flex-col gap-5" noValidate>
          <FormMessage formState={magicLinkState} />
          <FormField
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            required
            hint="We'll email you a link that signs you in. No password needed."
            defaultValue={magicLinkErrors?.fields?.email}
            errors={magicLinkErrors?.fieldErrors?.email}
          />
          <SubmitButton pendingLabel="Sending link…">Email me a sign-in link</SubmitButton>
        </form>
      </TabsContent>
    </Tabs>
  );
}
