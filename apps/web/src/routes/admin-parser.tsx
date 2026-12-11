import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ambilMetrikParser } from "@/lib/api";

function persentase(nilai: number): string {
  return `${Math.round(nilai * 100)}%`;
}

export function AdminParserPage() {
  const metrik = useQuery({
    queryKey: ["admin", "parser-metrics"],
    queryFn: ambilMetrikParser,
    retry: false,
  });

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col gap-5 px-5 py-8">
      <div className="flex flex-col gap-1">
        <Link className="text-xs font-semibold text-primary" to="/">
          ← Beranda
        </Link>
        <h1 className="font-headline-md font-semibold text-headline-md text-on-surface">Metrik Smart Paste</h1>
        <p className="font-body-md text-body-md text-text-secondary">
          Ringkasan internal akurasi parser dan pemakaian AI. Teks chat tidak ditampilkan.
        </p>
      </div>

      {metrik.isPending ? (
        <p className="font-body-md text-body-md text-text-secondary">Memuat metrik...</p>
      ) : metrik.error ? (
        <Card role="alert">
          <p className="font-body-md font-medium text-body-md text-status-danger">
            {metrik.error instanceof Error
              ? metrik.error.message
              : "Gagal memuat metrik."}
          </p>
        </Card>
      ) : metrik.data ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Card className="p-3">
              <p className="font-body-sm text-body-sm text-text-secondary">Total ekstraksi</p>
              <p className="font-label-lg font-semibold text-label-lg tabular-nums text-on-surface">
                {metrik.data.total}
              </p>
            </Card>
            <Card className="p-3">
              <p className="font-body-sm text-body-sm text-text-secondary">Parser</p>
              <p className="font-label-lg font-semibold text-label-lg tabular-nums text-on-surface">
                {metrik.data.parser}
              </p>
            </Card>
            <Card className="p-3">
              <p className="font-body-sm text-body-sm text-text-secondary">AI</p>
              <p className="font-label-lg font-semibold text-label-lg tabular-nums text-on-surface">
                {metrik.data.ai}
              </p>
            </Card>
            <Card className="p-3">
              <p className="font-body-sm text-body-sm text-text-secondary">Koreksi</p>
              <p className="font-label-lg font-semibold text-label-lg tabular-nums text-on-surface">
                {metrik.data.dikoreksi}
              </p>
            </Card>
            <Card className="p-3">
              <p className="font-body-sm text-body-sm text-text-secondary">Hit rate</p>
              <p className="font-label-lg font-semibold text-label-lg tabular-nums text-status-success">
                {persentase(metrik.data.hitRateParser)}
              </p>
            </Card>
            <Card className="p-3">
              <p className="font-body-sm text-body-sm text-text-secondary">Token AI</p>
              <p className="font-label-lg font-semibold text-label-lg tabular-nums text-on-surface">
                {metrik.data.tokenAi}
              </p>
            </Card>
          </div>

          <Card className="flex flex-col gap-2">
            <p className="font-body-md text-body-md text-text-secondary">
              Akurasi final {persentase(metrik.data.akurasiFinal)}
            </p>
            <p className="font-body-sm text-body-sm text-text-secondary">
              Diambil {new Date(metrik.data.diambilPada).toLocaleString("id-ID")}
            </p>
          </Card>

          <Card className="flex flex-col gap-2">
            <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">Aktivitas terbaru</h2>
            {metrik.data.terbaru.length === 0 ? (
              <p className="font-body-md text-body-md text-text-secondary">Belum ada ekstraksi.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {metrik.data.terbaru.map((log, indeks) => (
                  <div
                    className="flex items-center justify-between gap-2 rounded-xl bg-surface-container-low px-3 py-2"
                    key={`${log.created_at}-${indeks}`}
                  >
                    <div className="min-w-0">
                      <p className="font-body-md font-medium text-body-md text-on-surface">{log.sumber}</p>
                      <p className="font-body-sm text-body-sm text-text-secondary">
                        {new Date(log.created_at).toLocaleString("id-ID")} · skor{" "}
                        {persentase(Number(log.skor))}
                      </p>
                      <p className="break-all font-body-sm text-body-sm text-text-secondary">
                        {log.sumber === "AI"
                          ? (log.model ?? "model tidak tercatat")
                          : "parser pola"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {log.dikoreksi ? (
                        <Badge variant="warning">Dikoreksi</Badge>
                      ) : (
                        <Badge variant="success">Asli</Badge>
                      )}
                      <span className="font-body-sm tabular-nums text-body-sm text-text-secondary">
                        {log.token} token
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      ) : null}
    </main>
  );
}
