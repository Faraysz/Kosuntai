import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  showSubtext = false,
  kosName,
}: {
  className?: string;
  showSubtext?: boolean;
  kosName?: string | null;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-4.5 w-4.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20h14V9.5" />
          <path d="M9.5 20v-5.5a2.5 2.5 0 0 1 5 0V20" />
        </svg>
      </div>
      <div className="min-w-0 leading-tight">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-semibold tracking-tight text-slate-900">
            Kosuntai
          </span>
        </div>
        {showSubtext ? (
          <p className="truncate text-[11px] text-slate-500">
            {kosName || "Manajemen Kos"}
          </p>
        ) : null}
      </div>
    </div>
  );
}
