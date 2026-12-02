import { cn } from "@growexa/ui";

/** Shared focus + contrast chrome for native selects/textareas in CRM/agency shells. */
export const formControlClassName = cn(
  "w-full rounded-md border border-border bg-bg-elevated px-3 text-sm text-ink",
  "focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus",
);

export const selectControlClassName = cn(formControlClassName, "h-10");

export const textareaControlClassName = cn(formControlClassName, "py-2");
