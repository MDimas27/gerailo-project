import { useId, type ComponentProps, type ReactNode } from "react";

import { cn } from "@/lib/utils";

type InputProps = ComponentProps<"input"> & {
  label?: string;
  error?: string;
  ikon?: ReactNode;
};

// M1 K7 — Input backward-compatible:
// - tanpa label/error/ikon → input polos (perilaku lama untuk 11 pemakai existing)
// - dengan label/error/ikon → field ala Stitch (design auth M1): label + ikon +
//   wrapper 48px rounded-xl + aria-invalid/aria-describedby + pesan error.
export function Input({ className, label, error, ikon, id, ...props }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const errorId = error ? `${inputId}-error` : undefined;

  if (!label && !error && !ikon) {
    return (
      <input
        id={id}
        className={cn(
          "min-h-12 w-full rounded-xl border border-border bg-surface px-3 font-body-md text-body-md text-on-surface shadow-sm outline-none placeholder:text-outline transition-all focus:bg-surface-bright disabled:opacity-60",
          className,
        )}
        {...props}
      />
    );
  }

  return (
    <div className="space-y-1.5">
      {label ? (
        <label htmlFor={inputId} className="text-xs font-bold text-on-surface block">
          {label}
        </label>
      ) : null}
      <div
        className={cn(
          "flex items-center h-12 rounded-xl bg-surface-container-low border px-3.5 gap-2.5 focus-within:border-primary focus-within:bg-surface transition-colors",
          error ? "border-status-danger" : "border-border",
        )}
      >
        {ikon ? <span className="shrink-0 text-text-secondary">{ikon}</span> : null}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          className={cn(
            "w-full bg-transparent text-sm font-semibold text-on-surface placeholder:text-text-secondary/70 focus:outline-none disabled:opacity-60",
            className,
          )}
          {...props}
        />
      </div>
      {error ? (
        <p id={errorId} className="text-xs font-medium text-status-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
