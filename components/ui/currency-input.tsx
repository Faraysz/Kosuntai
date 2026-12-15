"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

function formatRibuan(value: number): string {
  return new Intl.NumberFormat("id-ID").format(Math.max(0, Math.floor(value)));
}

export interface CurrencyInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "value" | "onChange"
  > {
  value: number | undefined | null;
  onValueChange: (value: number) => void;
  showZero?: boolean;
}

export const CurrencyInput = React.forwardRef<
  HTMLInputElement,
  CurrencyInputProps
>(
  (
    {
      className,
      value,
      onValueChange,
      showZero = false,
      disabled,
      placeholder = "0",
      ...props
    },
    ref
  ) => {
    const numeric = typeof value === "number" && !Number.isNaN(value) ? value : 0;
    const displayValue =
      numeric > 0 ? formatRibuan(numeric) : showZero ? "0" : "";

    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
      const digits = e.target.value.replace(/\D/g, "");
      if (!digits) {
        onValueChange(0);
        return;
      }
      const parsed = parseInt(digits, 10);
      onValueChange(Number.isNaN(parsed) ? 0 : parsed);
    }

    return (
      <div className="relative flex items-center">
        <span
          className={cn(
            "pointer-events-none absolute left-3 select-none text-xs font-semibold text-slate-500",
            disabled && "opacity-60"
          )}
        >
          Rp
        </span>
        <input
          ref={ref}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          disabled={disabled}
          placeholder={placeholder}
          value={displayValue}
          onChange={handleChange}
          className={cn(
            "flex h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-1.5 text-sm text-slate-900 tabular-nums transition-colors placeholder:text-slate-400 focus-visible:outline-none focus-visible:border-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-500/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60",
            className
          )}
          {...props}
        />
      </div>
    );
  }
);
CurrencyInput.displayName = "CurrencyInput";
