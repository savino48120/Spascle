import { z } from "zod";
import { SCIENTIFIC_CONTEXTS } from "@/lib/constants/contexts";
import type { ScientificContextSlug } from "@/types/content";

const SCIENTIFIC_CONTEXT_SLUGS = SCIENTIFIC_CONTEXTS.map((scientificContext) => scientificContext.slug) as [
  ScientificContextSlug,
  ...ScientificContextSlug[],
];

/** A scientific context slug (matches the `profiles.scientific_context` check). */
export const scientificContextSchema = z.enum(SCIENTIFIC_CONTEXT_SLUGS);

/** Looks like a link or an email address (same idea as `league_display_name()` in the database). */
const DISPLAY_NAME_LINK_PATTERN = /(https?:|www\.|@|\.(com|net|org|io|xyz|ru)\b)/i;

/** Typed to confirm account deletion. */
export const DELETE_ACCOUNT_CONFIRMATION = "DELETE";

/**
 * Profile settings form. Shared by the form (limits) and `updateProfile`
 * (authoritative). The time zone is checked against the database's list by
 * `prepare_profile_row()`.
 */
export const profileSettingsSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Use at least 2 characters.")
    .max(32, "Use 32 characters or fewer.")
    // Names appear on league leaderboards; keep links and addresses off them (also masked by `league_display_name()`).
    .refine((displayName) => !DISPLAY_NAME_LINK_PATTERN.test(displayName), "Leave out links and email addresses."),
  timeZone: z
    .string()
    .min(1, "Choose a time zone.")
    .max(64)
    .regex(/^[A-Za-z0-9_+\-/]+$/, "Choose a time zone from the list."),
  scientificContext: scientificContextSchema,
  // An unticked checkbox sends nothing.
  isLeagueOptOut: z.literal("on").optional().transform((checkboxValue) => checkboxValue === "on"),
});

export const deleteAccountSchema = z.object({
  confirmation: z.literal(DELETE_ACCOUNT_CONFIRMATION, `Type ${DELETE_ACCOUNT_CONFIRMATION} to confirm.`),
});
