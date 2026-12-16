# SPASCLE: API Contracts

Status: Living document. Covers what is implemented; update it in the same PR as any change.
Last updated: 16 December 2026 (M2: authentication)

SPASCLE has no public REST API. The browser talks to the server through
**Server Actions** (form submissions) and a few **Route Handlers**. The
database is reached only from the server, with the learner's own session, so
Row Level Security applies to every query.

Every Server Action is a public endpoint: it validates its input with Zod on
the server, whatever the form did, and never trusts a user id sent by the client.

---

## 1. Shared types

```ts
// lib/auth/form-state.ts
type AuthFormState =
  | { status: "idle" }
  | {
      status: "error";
      message?: string;                                  // shown in an alert
      fieldErrors?: Partial<Record<string, string[]>>;   // shown under each field
      fields?: Partial<Record<string, string>>;           // safe input echoed back (never passwords)
    }
  | { status: "success"; message: string };
```

Actions are called with `useActionState(action, { status: "idle" })`, so each
has the signature `(previousState: AuthFormState, formData: FormData) => Promise<AuthFormState>`.

Errors never reveal whether an email has an account. Supabase Auth applies the
rate limits configured in `supabase/config.jsonc`; a rate-limited call returns
"Too many attempts...". When Supabase isn't configured, every action returns
"Accounts aren't available right now".

---

## 2. Auth Server Actions (`services/auth/actions.ts`)

| Action | Form fields (Zod schemas in `lib/validations/auth.ts`) | Success | Notable errors |
|---|---|---|---|
| `signUp` | `displayName` 2–32 chars, `email`, `password` (8–72, a letter and a digit), `timeZone` (set from the browser) | `success`: "We sent a confirmation link..." (also for an existing email) | field errors, `weak_password` |
| `signInWithPassword` | `email`, `password`, optional `next` | Redirects to `next` if it passes the allow-list, else `/journey` | "Email or password is incorrect.", "Please confirm your email first." |
| `sendMagicLink` | `email` | `success`: "If ... has an account..." | never creates accounts |
| `requestPasswordReset` | `email` | `success`: "If ... has an account..." | |
| `updatePassword` | `password`, `confirmPassword` (must match) | Redirects to `/journey` | no session: "Your reset link has expired"; `same_password` |
| `signOut` | none | Signs out this device, redirects to `/` | errors are logged; the redirect still happens |

Redirect allow-list (`lib/auth/redirect.ts`): `/journey`, `/learn...`,
`/reset-password`. Protocol-relative URLs, backslashes, other hosts and paths
that normalise outside the list fall back to `/journey`.

---

## 3. Route Handlers

### `GET /auth/confirm`

Target of every auth email (`supabase/templates/*.html`).

| Query parameter | Rule |
|---|---|
| `token_hash` | required, at most 512 characters |
| `type` | one of `email`, `recovery`, `signup`, `magiclink`, `email_change`, `invite` |
| `next` | optional; passed through the redirect allow-list |

- Success: verifies the token (`verifyOtp`), sets the session cookies, `307` to `next`.
- Any failure (missing, invalid, expired or reused link): `307` to `/sign-in?error=link-invalid`.

---

## 4. Server-side reads (not callable from the browser)

| Function | Returns | Notes |
|---|---|---|
| `getCurrentUser()` (`services/auth/`) | `{ id, email } \| null` | Verified with `auth.getClaims()`; memoised per request |
| `getCurrentProfile()` (`services/profile/`) | `{ userId, email, displayName, timeZone } \| null` | RLS limits the query to the learner's row |
| `getJourneyState()` (`services/gamification/`) | `JourneyState` (`types/gamification.ts`) | `isGuest` when signed out |

---

## 5. Database (Supabase Data API)

The app only uses the Data API with the learner's session. Direct access with
the publishable key is limited by these rules.

### `public.profiles`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid, PK | = `auth.users.id`, cascades on delete |
| `display_name` | text | 2–32 characters |
| `time_zone` | text | valid IANA zone (checked by trigger), default `UTC` |
| `scientific_context` | text | one of the six context slugs, default `materials-science` |
| `is_league_opt_out` | boolean | default `false` |
| `created_at`, `updated_at` | timestamptz | `updated_at` maintained by trigger |

| Operation | `anon` | `authenticated` |
|---|---|---|
| select | none | own row only |
| insert | none | none (created by `handle_new_user()` on sign-up) |
| update | none | own row; only `display_name`, `time_zone`, `scientific_context`, `is_league_opt_out` |
| delete | none | none (removed with the auth user) |

Covered by `supabase/tests/profiles.db.test.ts` (`npm run test:db`).
