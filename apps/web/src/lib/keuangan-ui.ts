/**
 * Helper UI Keuangan G8d — murni presentasi, tanpa angka paralel:
 * - waktuRelatifWib: kalender WIB (keluarga #92/#94 — bukan tanggal UTC).
 * - formatPersenLabaKotor: persen laba kotor 1 desimal via BigInt (tanpa
 *   Number()); pendapatan ≤ 0 → null (chip disembunyikan — N3).
 * - labelStatusPesanan: teks presentasi dari enum kanonik 0003:19 — tanpa
 *   enum/status baru.
 */
export function labelStatusPesanan(status: string): string {
  const peta: Record<string, string> = {
    DRAFT: "Draf",
    DIKONFIRMASI: "Dikonfirmasi",
    DP_DITERIMA: "DP diterima",
    SIAP_DIKIRIM: "Siap dikirim",
    DIKIRIM: "Dikirim",
    SELESAI: "Selesai",
    BATAL: "Batal",
  };

  return peta[status] ?? status;
}

/** Jam "HH:MM" WIB dari instant (pad 2, separator ':'). */
function jamWib(waktu: string | Date): string {
  const instant = waktu instanceof Date ? waktu.getTime() : Date.parse(waktu);
  const d = new Date(instant + 7 * 60 * 60 * 1000);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

/** Tanggal "YYYY-MM-DD" WIB (kalender WIB — keluarga tanggalWib beranda). */
function tanggalWibDari(waktu: string | Date): string {
  const instant = waktu instanceof Date ? waktu.getTime() : Date.parse(waktu);
  return new Date(instant + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * "Hari Ini · HH:MM" / "Kemarin · HH:MM" / "DD MMM · HH:MM" — kalender WIB.
 * N3: UTC 16:59 (23:59 WIB) = "Kemarin" bila sekarang 00:00 WIB berikutnya.
 */
export function waktuRelatifWib(
  waktu: string | Date,
  sekarang: Date = new Date(),
): string {
  const tanggal = tanggalWibDari(waktu);
  const jam = jamWib(waktu);

  if (tanggal === tanggalWibDari(sekarang)) {
    return `Hari Ini · ${jam}`;
  }

  if (tanggal === tanggalWibDari(new Date(sekarang.getTime() - 24 * 60 * 60 * 1000))) {
    return `Kemarin · ${jam}`;
  }

  const bulan = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.parse(`${tanggal}T00:00:00.000Z`)));

  return `${bulan} · ${jam}`;
}

/**
 * Persen laba kotor 1 desimal ("37,5%") via BigInt — tanpa Number().
 * pendapatan ≤ 0 → null (chip disembunyikan — N3).
 */
export function formatPersenLabaKotor(
  labaKotor: bigint,
  pendapatan: bigint,
): string | null {
  if (pendapatan <= 0n) {
    return null;
  }

  const permil = (labaKotor * 1000n) / pendapatan;
  const negatif = permil < 0n;
  const absolut = negatif ? -permil : permil;
  const utuh = absolut / 10n;
  const desimal = absolut % 10n;

  return `${negatif ? "-" : ""}${utuh},${desimal}%`;
}
