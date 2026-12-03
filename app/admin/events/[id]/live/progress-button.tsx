"use client";

import { useActionState } from "react";
import { ConfirmButton } from "../../../confirm-button";
import { btnDanger, btnPlain } from "../../../ui";

export function ProgressButton({ action, label, message, disabled = false, danger = false }: {
  action: () => Promise<{ error?: string }>;
  label: string;
  message: string;
  disabled?: boolean;
  danger?: boolean;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form action={submit} className="min-w-0">
      <fieldset disabled={disabled || pending}>
        <ConfirmButton className={danger ? btnDanger : btnPlain} message={message}>
          {pending ? "Saving..." : label}
        </ConfirmButton>
      </fieldset>
      {state.error && <p role="alert" className="mt-2 wrap-anywhere font-semibold text-brand-red">{state.error}</p>}
    </form>
  );
}
