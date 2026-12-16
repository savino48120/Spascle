import { describe, expect, it } from "vitest";
import { resetPasswordSchema, signInSchema, signUpSchema } from "./auth";

describe("signUpSchema", () => {
  const validSignUp = { displayName: " Ada ", email: " Ada@Example.org ", password: "lattice42" };

  it("trims the name and normalises the email", () => {
    expect(signUpSchema.parse(validSignUp)).toMatchObject({ displayName: "Ada", email: "ada@example.org" });
  });

  it.each([
    ["a short name", { displayName: "A" }],
    ["a long name", { displayName: "x".repeat(33) }],
    ["an invalid email", { email: "not-an-email" }],
    ["a short password", { password: "abc12" }],
    ["a password without numbers", { password: "latticelattice" }],
    ["a password without letters", { password: "1234567890" }],
  ])("rejects %s", (_, override) => {
    expect(signUpSchema.safeParse({ ...validSignUp, ...override }).success).toBe(false);
  });
});

describe("signInSchema", () => {
  it("requires a password but not the sign-up rules", () => {
    expect(signInSchema.safeParse({ email: "ada@example.org", password: "x" }).success).toBe(true);
    expect(signInSchema.safeParse({ email: "ada@example.org", password: "" }).success).toBe(false);
  });
});

describe("resetPasswordSchema", () => {
  it("requires matching passwords", () => {
    const mismatch = resetPasswordSchema.safeParse({ password: "lattice42", confirmPassword: "lattice43" });
    expect(mismatch.success).toBe(false);
    expect(mismatch.error?.issues[0].path).toEqual(["confirmPassword"]);
    expect(resetPasswordSchema.safeParse({ password: "lattice42", confirmPassword: "lattice42" }).success).toBe(true);
  });
});
