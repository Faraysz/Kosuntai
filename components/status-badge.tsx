import { Badge } from "@/components/ui/badge";
import { getStatusBayarMeta } from "@/lib/utils";

export function PaymentStatusBadge({ status }: { status: string }) {
  const meta = getStatusBayarMeta(status);
  const variant =
    meta.tone === "success"
      ? "success"
      : meta.tone === "warning"
      ? "warning"
      : "destructive";

  const dotColor =
    meta.tone === "success"
      ? "bg-emerald-500"
      : meta.tone === "warning"
      ? "bg-amber-500"
      : "bg-rose-500";

  return (
    <Badge variant={variant}>
      <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
      {meta.label}
    </Badge>
  );
}

export function ResidentStatusBadge({ status }: { status: string }) {
  if (status === "aktif") {
    return (
      <Badge variant="success">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Aktif
      </Badge>
    );
  }
  return (
    <Badge variant="secondary">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
      Keluar
    </Badge>
  );
}
