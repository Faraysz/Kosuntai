import Image from "next/image";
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
      <Image
        src="/logo.png"
        alt="Kosuntai"
        width={36}
        height={36}
        className="h-9 w-9 shrink-0 object-contain"
        priority
      />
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
