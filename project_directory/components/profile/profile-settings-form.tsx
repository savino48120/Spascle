"use client";

import { CircleCheck } from "lucide-react";
import { useActionState, useEffect, useId, useRef } from "react";
import { FormField } from "@/components/auth/form-field";
import { FormMessage } from "@/components/auth/form-message";
import { SubmitButton } from "@/components/auth/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useGlobalContext } from "@/hooks/use-learning-preferences";
import { INITIAL_AUTH_FORM_STATE } from "@/lib/auth/form-state";
import { SCIENTIFIC_CONTEXTS } from "@/lib/constants/contexts";
import { scientificContextSchema } from "@/lib/validations/profile";
import { updateProfile } from "@/services/profile/actions";
import type { LearnerProfile } from "@/services/profile/get-current-profile";
import type { ScientificContextSlug } from "@/types/content";

interface ProfileSettingsFormProps {
  profile: Pick<LearnerProfile, "displayName" | "timeZone" | "scientificContext" | "isLeagueOptOut">;
  /** IANA zones to offer, including the profile's current one. */
  timeZones: string[];
}

function FieldErrors({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <ul id={id} className="flex flex-col gap-1 text-body-sm text-error-emphasis">
      {errors.map((errorMessage) => <li key={errorMessage}>{errorMessage}</li>)}
    </ul>
  );
}

/**
 * Edits the learner's own profile. Saving also applies the default
 * scientific field on this device, so lessons switch straight away.
 */
export function ProfileSettingsForm({ profile, timeZones }: ProfileSettingsFormProps) {
  const [formState, updateProfileAction] = useActionState(updateProfile, INITIAL_AUTH_FORM_STATE);
  const [, setGlobalContext] = useGlobalContext();
  const fieldIdPrefix = useId();
  const errorState = formState.status === "error" ? formState : undefined;
  const timeZoneErrorsId = `${fieldIdPrefix}-time-zone-errors`;

  const submittedContextRef = useRef<ScientificContextSlug | null>(null);

  function submitProfile(formData: FormData) {
    const parsedContext = scientificContextSchema.safeParse(formData.get("scientificContext"));
    submittedContextRef.current = parsedContext.success ? parsedContext.data : null;
    updateProfileAction(formData);
  }

  // Apply the saved field on this device once the server has accepted it.
  useEffect(() => {
    if (formState.status === "success" && submittedContextRef.current) setGlobalContext(submittedContextRef.current);
  }, [formState, setGlobalContext]);

  return (
    <Card className="gap-5">
      <h2 className="text-h4 text-foreground">Settings</h2>
      <form action={submitProfile} className="flex flex-col gap-5" noValidate>
        {formState.status === "success" ? (
          <Alert tone="success" role="status">
            <CircleCheck aria-hidden />
            <AlertDescription>{formState.message}</AlertDescription>
          </Alert>
        ) : (
          <FormMessage formState={formState} />
        )}

        <FormField
          name="displayName"
          label="Display name"
          autoComplete="nickname"
          required
          minLength={2}
          maxLength={32}
          hint="Shown on your journey. In leagues, others see your first name and last initial. 2 to 32 characters, no links."
          defaultValue={errorState?.fields?.displayName ?? profile.displayName}
          errors={errorState?.fieldErrors?.displayName}
        />

        <div className="flex flex-col gap-2">
          <Label htmlFor={`${fieldIdPrefix}-time-zone`}>Time zone</Label>
          <Select name="timeZone" defaultValue={profile.timeZone}>
            <SelectTrigger
              id={`${fieldIdPrefix}-time-zone`}
              aria-invalid={Boolean(errorState?.fieldErrors?.timeZone) || undefined}
              aria-describedby={errorState?.fieldErrors?.timeZone ? timeZoneErrorsId : `${fieldIdPrefix}-time-zone-hint`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {timeZones.map((timeZone) => (
                <SelectItem key={timeZone} value={timeZone}>
                  {timeZone.replaceAll("_", " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errorState?.fieldErrors?.timeZone ? (
            <FieldErrors id={timeZoneErrorsId} errors={errorState.fieldErrors.timeZone} />
          ) : (
            <p id={`${fieldIdPrefix}-time-zone-hint`} className="text-body-sm text-foreground-muted">
              Your day for streaks and daily quests starts at midnight here.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={`${fieldIdPrefix}-context`}>Default scientific field</Label>
          <Select name="scientificContext" defaultValue={profile.scientificContext}>
            <SelectTrigger id={`${fieldIdPrefix}-context`} aria-describedby={`${fieldIdPrefix}-context-hint`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SCIENTIFIC_CONTEXTS.map((scientificContext) => (
                <SelectItem key={scientificContext.slug} value={scientificContext.slug}>
                  {scientificContext.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p id={`${fieldIdPrefix}-context-hint`} className="text-body-sm text-foreground-muted">
            Lessons show examples from this field on every device you sign in on.
          </p>
        </div>

        <div className="flex items-start gap-3">
          <input
            id={`${fieldIdPrefix}-league-opt-out`}
            name="isLeagueOptOut"
            type="checkbox"
            defaultChecked={profile.isLeagueOptOut}
            aria-describedby={`${fieldIdPrefix}-league-hint`}
            className="mt-0.5 size-5 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          <div className="flex flex-col gap-1">
            <Label htmlFor={`${fieldIdPrefix}-league-opt-out`}>Keep me out of leagues</Label>
            <p id={`${fieldIdPrefix}-league-hint`} className="text-body-sm text-foreground-muted">
              You won&apos;t appear on any leaderboard. You keep your XP, streak and quests either way.
            </p>
          </div>
        </div>

        <div className="sm:w-48">
          <SubmitButton pendingLabel="Saving…">Save changes</SubmitButton>
        </div>
      </form>
    </Card>
  );
}
