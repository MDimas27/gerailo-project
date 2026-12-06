// Konten landing minimal (Task ④ W4-LAUNCH-GATE; konten DIBEKUKAN ACC PLAN 6 Des).
// Statis — tanpa query Supabase, tanpa dependency, tanpa janji berlebihan.
export const BLOK_HERO = {
  judul: "Dari chat WhatsApp jadi pesanan, stok, dan laporan.",
  subteks:
    "Gerailo mengubah chat WA jadi draft order terkonfirmasi — stok terpotong otomatis, jurnal double-entry rapi, laporan bisa dipercaya.",
};

export const BLOK_CTA = {
  label: "Mulai 14 hari",
  target: "/auth/register",
  keterangan: "Tanpa kartu kredit.",
};

export const BLOK_TIGA_KARTU = [
  {
    judul: "Smart Paste",
    isi: "Tempel chat WhatsApp, jadi pesanan yang rapi untuk kamu konfirmasi.",
  },
  {
    judul: "Katalog & halaman pembeli",
    isi: "Bagikan link toko lewat WhatsApp; pembeli melihat produk dan statusnya.",
  },
  {
    judul: "Laporan jurnal",
    isi: "Double-entry sejak hari pertama — angka yang bisa dipercaya.",
  },
];

export const BLOK_KEJUJURAN = [
  "Pembayaran antar pihak manual ke rekeningmu — platform tidak memegang dana.",
  "Data usahamu milikmu.",
];

export const FOOTER_LINKS = [
  { label: "Kebijakan Privasi", target: "/privasi" },
  { label: "Syarat Layanan", target: "/syarat" },
];
