"use client";

import { useState } from "react";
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
  const [navigationStarted, setNavigationStarted] = useState(false);
  const isPending = pending || (optimistic && navigationStarted);
  return (
    <button
      {...props}
      type="submit"
      className={className}
      disabled={disabled || isPending}
      aria-busy={isPending || undefined}
      onClick={(event) => {
        onClick?.(event);
        if (optimistic && !event.defaultPrevented) setNavigationStarted(true);
      }}
    >
      {isPending ? <span className="submit-spinner" aria-hidden="true" /> : null}
      <span>{isPending ? pendingText : children}</span>
    </button>
  );
}
