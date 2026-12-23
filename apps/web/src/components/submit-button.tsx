"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type SubmitButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type" | "children"> & {
  children: ReactNode;
  pendingText?: string;
  optimistic?: boolean;
};

export function SubmitButton({
  children,
  pendingText = "Working…",
  optimistic = false,
  className,
  disabled,
  onClick,
  ...props
}: SubmitButtonProps) {
  const { pending } = useFormStatus();
  const [clicked, setClicked] = useState(false);

  // Show the busy affordance the moment the user acts, so the UI never feels
  // inert — important on a cold/free-tier server. React's own `pending` drives
  // the DISABLED state, never the click handler: disabling a submit button
  // synchronously inside its own click cancels the form submission. React sets
  // `pending` only after it has taken over the submission, so disabling on it
  // is safe. `clicked` only affects the visual label/spinner, not `disabled`.
  const busy = pending || clicked;

  useEffect(() => {
    // If the action resolved without navigating away, clear the spinner.
    if (!pending && clicked) {
      const timer = setTimeout(() => setClicked(false), 4000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [pending, clicked]);

  return (
    <button
      {...props}
      type="submit"
      className={className}
      disabled={disabled || pending}
      aria-busy={busy || undefined}
      data-busy={busy || undefined}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setClicked(true);
      }}
    >
      {busy ? <span className="submit-spinner" aria-hidden="true" /> : null}
      <span>{busy ? pendingText : children}</span>
    </button>
  );
}
