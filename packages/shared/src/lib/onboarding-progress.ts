// M1 Extended E5 — progres checklist Beranda Toko Baru (design/stitch/
// empty_state_toko_baru + ACC C8: dihitung dari DB, tanpa localStorage).
// Tiga langkah desain; kata "Layanan" dipotong (Q4/Q7).
export type StatusLangkah = "selesai" | "aktif" | "menunggu";
export type NomorLangkah = 1 | 2 | 3;

export type ProgresChecklist = {
  adaProduk: boolean;
  adaOrder: boolean;
  katalogAktif: boolean;
};

export type LangkahChecklist = {
  nomor: NomorLangkah;
  judul: string;
  status: StatusLangkah;
  selesai: boolean;
};

const LABEL: Record<NomorLangkah, string> = {
  1: "Tambah Produk Pertama",
  2: "Catat Order Pertama via Smart Paste",
  3: "Bagikan Link Katalog ke Bio / Status WA",
};

function urutanSelesai(p: ProgresChecklist): boolean[] {
  return [p.adaProduk, p.adaOrder, p.katalogAktif];
}

export function getStepLabel(nomor: NomorLangkah): string {
  return LABEL[nomor];
}

export function isComplete(p: ProgresChecklist): boolean {
  return urutanSelesai(p).every(Boolean);
}

export function stepAktif(p: ProgresChecklist): NomorLangkah | null {
  const idx = urutanSelesai(p).findIndex((selesai) => !selesai);
  return idx === -1 ? null : ((idx + 1) as NomorLangkah);
}

export function getStepStatus(p: ProgresChecklist, nomor: NomorLangkah): StatusLangkah {
  if (urutanSelesai(p)[nomor - 1]) return "selesai";
  return stepAktif(p) === nomor ? "aktif" : "menunggu";
}

export function canSkip(p: ProgresChecklist): boolean {
  return !isComplete(p);
}

export function langkahChecklistProgresif(p: ProgresChecklist): LangkahChecklist[] {
  return ([1, 2, 3] as NomorLangkah[]).map((nomor) => {
    const status = getStepStatus(p, nomor);
    return {
      nomor,
      judul: getStepLabel(nomor),
      status,
      selesai: status === "selesai",
    };
  });
}
