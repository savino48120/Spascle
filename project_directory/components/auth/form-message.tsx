import { CircleAlert, CircleCheck } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { AuthFormState } from "@/lib/auth/form-state";

/** Announces a form's overall error or success message (field errors are shown on the fields). */
export function FormMessage({ formState }: { formState: AuthFormState }) {
  if (formState.status === "success") {
    return (
      <Alert tone="success" role="status">
        <CircleCheck aria-hidden />
        <AlertTitle>Check your inbox</AlertTitle>
        <AlertDescription>{formState.message}</AlertDescription>
      </Alert>
    );
  }
  if (formState.status === "error" && formState.message) {
    return (
      <Alert tone="error" role="alert">
        <CircleAlert aria-hidden />
        <AlertTitle>That didn&apos;t work</AlertTitle>
        <AlertDescription>{formState.message}</AlertDescription>
      </Alert>
    );
  }
  return null;
}
