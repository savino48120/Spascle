import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface FormFieldProps extends Omit<ComponentProps<"input">, "id" | "name"> {
  name: string;
  label: string;
  /** Hint shown under the field until there is an error. */
  hint?: string;
  errors?: string[];
}

/**
 * Labelled input with its hint and validation errors, wired up with
 * `aria-describedby` and `aria-invalid` so screen readers announce them.
 */
export function FormField({ name, label, hint, errors, ...inputProps }: FormFieldProps) {
  const inputId = `field-${name}`;
  const hasErrors = Boolean(errors?.length);
  const describedById = hasErrors ? `${inputId}-errors` : hint ? `${inputId}-hint` : undefined;

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={inputId}>{label}</Label>
      <Input id={inputId} name={name} aria-invalid={hasErrors || undefined} aria-describedby={describedById} {...inputProps} />
      {hasErrors ? (
        <ul id={`${inputId}-errors`} className="flex flex-col gap-1 text-body-sm text-error-emphasis">
          {errors?.map((errorMessage) => <li key={errorMessage}>{errorMessage}</li>)}
        </ul>
      ) : (
        hint && (
          <p id={`${inputId}-hint`} className="text-body-sm text-foreground-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
