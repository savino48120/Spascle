/**
 * Result of an auth form's Server Action, read with `useActionState`.
 * `fields` echoes safe (non-password) input so the form keeps it after an error.
 */
export type AuthFormState =
  | { status: "idle" }
  | {
      status: "error";
      message?: string;
      fieldErrors?: Partial<Record<string, string[]>>;
      fields?: Partial<Record<string, string>>;
    }
  | { status: "success"; message: string };

export type AuthFormError = Extract<AuthFormState, { status: "error" }>;

export const INITIAL_AUTH_FORM_STATE: AuthFormState = { status: "idle" };
