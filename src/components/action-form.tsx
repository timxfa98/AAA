"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button, type ButtonProps } from "@/components/ui/button";
import type { ActionState, Command } from "@/lib/data/commands";
import { cn } from "@/lib/utils";

/** Rückmeldung eines Befehls (Erfolg oder Fehler). */
export function ActionMessage({ state, className }: { state: ActionState; className?: string }) {
  if (!state) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={cn(
        "rounded-md border px-3 py-2 text-sm animate-rise",
        state.ok ? "border-win/40 bg-win/10 text-win" : "border-loss/40 bg-loss/10 text-loss",
        className,
      )}
    >
      {state.message}
    </p>
  );
}

/** Submit-Button, der sich während des laufenden Befehls selbst deaktiviert. */
export function SubmitButton({
  children,
  pendingText,
  disabled,
  ...props
}: ButtonProps & { pendingText?: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || disabled} aria-busy={pending} {...props}>
      {pending ? (pendingText ?? "…") : children}
    </Button>
  );
}

/**
 * Formular, das einen Befehl ausführt und dessen Meldung anzeigt.
 * `fields` werden als Hidden-Inputs mitgeschickt.
 */
export function ActionForm({
  action,
  fields,
  children,
  className,
  resetOnSuccess,
  confirm,
}: {
  action: Command;
  fields?: Record<string, string | number>;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  confirm?: string;
}) {
  const [state, formAction] = useActionState((_: ActionState, fd: FormData) => action(fd), null);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state?.ok) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={ref}
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {fields &&
        Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      <ActionMessage state={state} className="mt-3" />
    </form>
  );
}

/** Ein einzelner Button, der einen Befehl auslöst. */
export function ActionButton({
  action,
  fields,
  children,
  confirm,
  formClassName,
  ...buttonProps
}: {
  action: Command;
  fields?: Record<string, string | number>;
  confirm?: string;
  formClassName?: string;
} & ButtonProps) {
  return (
    <ActionForm action={action} fields={fields} confirm={confirm} className={formClassName}>
      <SubmitButton {...buttonProps}>{children}</SubmitButton>
    </ActionForm>
  );
}
