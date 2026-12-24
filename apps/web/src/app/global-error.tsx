"use client";

import { useEffect } from "react";

import { reportError } from "@/lib/report-error";

// Catches errors thrown in the root layout itself. It must render its own
// <html>/<body> because it replaces the whole document shell.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError(error, { boundary: "global", digest: error.digest });
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "1.25rem",
          background: "#0a0a0c",
          color: "#f3efe6",
          fontFamily: "system-ui, sans-serif",
          textAlign: "center",
          padding: "0 1.25rem",
        }}
      >
        <h1 style={{ fontSize: "1.75rem", fontWeight: 500, color: "#f6f2e9" }}>
          We hit an unexpected error.
        </h1>
        <p style={{ maxWidth: "28rem", lineHeight: 1.7, color: "#a8a295" }}>
          The issue has been logged. Please try again.
        </p>
        <button
          type="button"
          onClick={reset}
          style={{
            border: "none",
            borderRadius: "0.75rem",
            padding: "0.75rem 1.5rem",
            fontSize: "0.875rem",
            fontWeight: 600,
            color: "#17130a",
            background: "linear-gradient(to bottom right, #e2cb95, #c9a96a)",
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
