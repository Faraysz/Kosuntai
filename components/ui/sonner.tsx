"use client";

import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return (
    <Sonner
      position="top-right"
      richColors
      toastOptions={{
        classNames: {
          toast: "border border-slate-200 shadow-md rounded-xl text-sm",
        },
      }}
    />
  );
}
