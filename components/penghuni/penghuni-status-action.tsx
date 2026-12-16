"use client";

import { startTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function PenghuniStatusAction({
  id,
  nama,
  status,
}: {
  id: string;
  nama: string;
  status: string;
}) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  async function handleToggle() {
    const nextStatus = status === "aktif" ? "keluar" : "aktif";
    setIsLoading(true);
    try {
      const res = await fetch(`/api/penghuni/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const payload = await res.json();
      if (!res.ok) {
        toast.error(payload.error || "Gagal mengubah status penghuni.");
        return;
      }

      if (nextStatus === "aktif") {
        toast.success(`${nama} diaktifkan kembali. Silakan catat sewa baru.`);
        router.push(`/pembayaran/baru?penghuniId=${id}`);
      } else {
        toast.success(`${nama} ditandai sudah keluar.`);
        startTransition(() => {
          router.refresh();
        });
      }
    } catch {
      toast.error("Gagal menghubungi server.");
    } finally {
      setIsLoading(false);
    }
  }

  if (status === "aktif") {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={handleToggle}
        disabled={isLoading}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <LogOut className="h-4 w-4 text-slate-500" />
        )}
        Tandai Keluar
      </Button>
    );
  }

  return (
    <Button
      variant="default"
      size="sm"
      onClick={handleToggle}
      disabled={isLoading}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <RotateCcw className="h-4 w-4" />
      )}
      Sewa Lagi
    </Button>
  );
}
