// Modul 4 Fase 0 — konten Landing v4 (/mulai), statis tanpa query/DB.
// SSoT visual: design/stitch/landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm/code.html
// (ekspor 15 Des 2026) + kontrak copy ACC plan (OPSI B: "Segera hadir" tanpa angka).
// Tidak ada angka harga paket/kuota/trial di sini (harga = hipotesis blueprint §12.2).

export type NamaIkonLanding =
  | "arrow_forward"
  | "verified"
  | "check_circle"
  | "check"
  | "workspace_premium"
  | "calculate"
  | "psychology_alt"
  | "verified_user"
  | "inbox_customize"
  | "tune"
  | "link"
  | "chat";

export const MEREK = {
  nama: "Gerailo",
  tagline: "Pendamping Usaha UMKM & Pekerja Mandiri",
  logoSrc: "/icons/icon-192.png",
  logoAlt: "Logo Gerailo",
} as const;

export const TAUTAN = {
  mulai: "/mulai",
  daftar: "/auth/register",
  masuk: "/auth/login",
  privasi: "/privasi",
  syarat: "/syarat",
} as const;

export const LABEL_SEGERA = "Segera hadir";

export const NAVIGASI = [
  { label: "Kenapa Gerailo", href: "#akar-masalah" },
  { label: "Sebelum & Sesudah", href: "#sebelum-sesudah" },
  { label: "Kredibilitas & Keuangan", href: "#pilar-solusi" },
  { label: "Mulai Gratis", href: "#harga" },
] as const;

export const CTA = {
  masuk: "Masuk",
  mulaiGratis: "Mulai Gratis",
  hero: "Mulai Gratis Sekarang",
  lihat: "Lihat Perubahannya",
  starter: "Mulai Gratis",
  pro: "Pro — Segera hadir",
  akhir: "Buat Toko Pertama Anda",
  catatanAkhir: "Bisa langsung coba dengan data contoh",
} as const;

export const HERO = {
  lencana: "Untuk Pemula Usaha, Pekerja Mandiri & UMKM WhatsApp",
  judul: "Mulai & Besarkan Usaha Tanpa Takut Salah Hitung, Tanpa Terlihat Kecil.",
  subteks:
    "Tidak perlu jago akuntansi atau punya website mahal. Dari satu aplikasi ringan, Gerailo mengubah chat WhatsApp menjadi katalog rapi, halaman transaksi profesional, tracking order klien, sekaligus menghitung HPP & estimasi laba Anda secara otomatis.",
  trust: [
    "Tanpa rumus Excel atau istilah akuntansi rumit",
    "Pembayaran langsung ke rekeningmu",
  ],
} as const;

export const KREDIBILITAS = {
  judul: "Satu Order Masuk → Dua Dampak Sekaligus Otomatis",
  labelContoh: "Contoh perhitungan",
  panelPembeli: {
    judul: "Yang Dilihat Pembeli Anda (Kredibel & Profesional)",
    chip: "Halaman Publik",
    url: "gerailo.com/t/a8f3x9k2",
    status: "Halaman Transaksi & Tracking",
    produk: "Dapur Contoh • 2x Paket Nasi Box Premium",
    detail: "Status: Sedang Disiapkan • DP Lunas",
  },
  panelHitung: {
    judul: "Yang Dihitungkan untuk Anda (Tanpa Bingung Rumus)",
    baris: [
      { label: "Harga Jual", nilai: "Rp450.000" },
      { label: "Modal (HPP)", nilai: "Rp260.000" },
      { label: "Estimasi Untung", nilai: "+Rp190.000" },
    ],
    catatan: "Aman, Tidak Rugi",
  },
} as const;

export const AKAR_MASALAH = {
  eyebrow: "Akar Masalah di Lapangan",
  judul:
    "Banyak Usaha Bagus Gagal Bertahan Bukan Karena Sepi Pembeli, Tapi Karena 3 Hal Ini",
  subteks:
    "Entah Anda baru pertama kali mencoba berjualan, seorang pekerja lepas, atau pelaku UMKM yang sudah jalan—tiga ketakutan ini hampir selalu muncul.",
  kartu: [
    {
      ikon: "psychology_alt" as NamaIkonLanding,
      warna: "bg-tertiary-fixed text-tertiary",
      judul: "Takut Salah Hitung HPP & Uang Tercampur",
      isi: "Orang awam sering ragu memulai karena bingung memisahkan uang modal, ongkos bahan, dan keuntungan. Akhirnya jualan terasa ramai, tapi saldo di rekening tetap tipis.",
    },
    {
      ikon: "verified_user" as NamaIkonLanding,
      warna: "bg-secondary-container text-primary",
      judul: 'Pembeli Ragu Karena Terlihat "Kurang Resmi"',
      isi: "Kirim daftar harga lewat teks panjang atau foto berantakan di chat membuat calon pembeli ragu transfer DP—apalagi untuk order pertama kali atau pesanan bernilai besar.",
    },
    {
      ikon: "inbox_customize" as NamaIkonLanding,
      warna: "bg-surface-container text-primary",
      judul: "Operasional Keteteran & Tagihan Terlupa",
      isi: 'Pesanan tertimbun chat lain, lupa siapa yang baru bayar DP dan siapa yang COD, serta habis waktu membalas pertanyaan "kak, pesanan saya sudah sampai mana?".',
    },
  ],
} as const;

export const SEBELUM_SESUDAH = {
  eyebrow: "Transformasi Usaha Anda",
  judul: "Kendala Sebelum vs Ketenangan Sesudah Pakai Gerailo",
  subteks:
    "Lihat bagaimana operasional harian, pencatatan uang, dan kepercayaan pelanggan berubah total tanpa perlu belajar sistem yang rumit.",
  labelSebelum: "Sebelum",
  labelSesudah: "Sesudah Pakai Gerailo",
  baris: [
    {
      nomor: "1. Keuangan & HPP",
      judul: "Hitung Modal & Laba",
      sebelum:
        "Takut rugi saat kasih diskon atau terima order karena tidak tahu HPP pasti. Catatan uang masuk & piutang sering tercecer di chat.",
      sesudah:
        "HPP & estimasi laba dihitung otomatis tiap order selesai. Catat uang masuk & piutang langsung dari HP—cocok untuk pemula & pekerja mandiri.",
      badgeSesudah: false,
    },
    {
      nomor: "2. Kredibilitas",
      judul: "Kepercayaan Pembeli",
      sebelum:
        "Pembeli ragu karena transaksi hanya berupa chat polos tanpa katalog, tanpa rincian tagihan rapi, dan harus tanya manual progresnya.",
      sesudah:
        "Usaha langsung punya katalog publik, halaman transaksi resmi, & link tracking tanpa login lengkap dengan foto progres dan bukti serah terima.",
      badgeSesudah: false,
    },
    {
      nomor: "3. Operasional",
      judul: "Pesanan & Progres",
      sebelum:
        "Order menumpuk di chat WA, salah catat detail pesanan, dan lupa urutan pengerjaan karena tidak ada daftar kerja yang terstruktur.",
      sesudah:
        "Salin chat WA ke Smart Paste → draft order jadi dalam hitungan detik. Status pengerjaan berjalan bertahap rapi hingga bukti serah terima.",
      badgeSesudah: false,
    },
    {
      nomor: "4. Pembayaran",
      judul: "DP, COD & Piutang",
      sebelum:
        "Sering lupa menagih sisa pelunasan setelah barang dikirim atau pesanan selesai karena catatan DP terselip di galeri bukti transfer.",
      sesudah:
        "Status Belum Bayar, DP Masuk, COD, & Lunas terpantau jelas. Total piutang yang masih harus ditagih selalu tampil di beranda.",
      badgeSesudah: false,
    },
  ],
} as const;

export const PILAR_SOLUSI = {
  eyebrow: "3 Pilar Kenaikan Kelas UMKM",
  judul: "Dirancang Agar Pemula Merasa Mampu, dan Klien Merasa Yakin",
  kartu: [
    {
      badge: "Pilar 1 • Keuangan Tanpa Pusing",
      ikon: "calculate" as NamaIkonLanding,
      judul: "Pencatatan Keuangan & HPP untuk Orang Awam",
      isi: "Anda cukup isi harga jual dan modal awal sekali saja. Setiap transaksi masuk atau pelunasan DP, Gerailo otomatis memisahkan omzet, modal, piutang, dan estimasi laba (sebelum pajak & biaya yang belum tercatat)—siap diekspor ke CSV kapan saja.",
      bawah: "Cocok untuk pekerja mandiri & pemula",
      badgeSekunder: "bg-secondary-container text-primary",
      workMode: false,
    },
    {
      badge: "Pilar 2 • Wajah Usaha Profesional",
      ikon: "workspace_premium" as NamaIkonLanding,
      judul: "Katalog, Transaksi & Tracking Sekelas Brand",
      isi: "Tingkatkan kepercayaan pembeli sejak klik pertama. Bagikan katalog gerailo.com/toko/... di bio media sosial, berikan halaman detail transaksi resmi, dan kirim link tracking tanpa login agar klien tenang memantau progresnya.",
      bawah: "Pembeli tidak perlu instal aplikasi",
      badgeSekunder: "bg-tertiary-fixed text-tertiary",
      workMode: false,
    },
    {
      badge: "Pilar 3 • Operasional Rapi & Luwes",
      ikon: "tune" as NamaIkonLanding,
      judul: "Kelola Pesanan & Pengerjaan Bertahap dalam Satu Pintu",
      isi: "Ubah chat WA jadi pesanan dalam hitungan detik lewat Smart Paste. Untuk pekerjaan jasa & proyek, kelola alur kerja bertahap—checklist, catatan progres, status bayar terpisah (COD/DP), foto progres, hingga bukti serah terima resmi.",
      bawah: "Plus foto progres & bukti serah terima",
      badgeSekunder: "bg-tertiary-fixed text-tertiary",
      workMode: false,
    },
  ],
} as const;

export const TRUST = {
  eyebrow: "Contoh Skenario Penggunaan",
  judul: "Bagaimana Gerailo Membantu Usaha Sehari-hari",
  kartu: [
    {
      kutipan:
        "Sebelumnya takut buka PO kue karena bingung hitung modal bahan dan takut salah catat yang sudah DP. Dengan input HPP sekali, estimasi untung tiap order langsung terlihat.",
      label: "Contoh Alur Pemula Usaha",
      keterangan: "Usaha Kuliner & PO Rumahan",
    },
    {
      kutipan:
        "Untuk pekerja mandiri atau custom order bernilai besar, kirim link tracking resmi lengkap dengan rincian DP/pelunasan membuat klien jauh lebih percaya.",
      label: "Contoh Alur Order Bertahap",
      keterangan: "Pekerja Mandiri & Custom Order",
    },
    {
      kutipan:
        "Saat orderan COD dan transfer masuk bersamaan, tinggal tempel chat di Smart Paste dan kirim 1 link tracking tanpa login—hemat waktu balas chat satu per satu.",
      label: "Contoh Alur Reseller & Retail",
      keterangan: "Toko Online WhatsApp",
    },
  ],
} as const;

export const HARGA = {
  eyebrow: "Mulai Tanpa Beban",
  judul: "Mulai Gratis untuk Usaha Pertama Anda",
  subteks:
    "Pembayaran langsung ke rekeningmu. Rincian paket dan harga sedang disiapkan — Segera hadir.",
  starter: {
    label: "Starter • Untuk Memulai",
    judulHarga: "Harga & kuota: Segera hadir",
    deskripsi:
      "Semua fondasi agar usaha terlihat profesional & transaksi tercatat rapi sejak hari pertama.",
    fitur: [
      "Katalog Publik & Halaman Transaksi Resmi",
      "Smart Paste WA & Link Tracking Tanpa Login",
      "Catat Uang Masuk & Piutang COD/DP",
      "Batas pemakaian & kuota AI — Segera hadir",
    ],
  },
  pro: {
    label: "Pro Usaha • Siap Tumbuh",
    judulHarga: "Harga & kapasitas: Segera hadir",
    deskripsi: "Paket untuk usaha yang butuh kapasitas lebih besar — Segera hadir.",
    fitur: [
      "Hitung HPP & Laporan Estimasi Laba (Export CSV)",
      "Kapasitas order & katalog lebih besar — Segera hadir",
      "Foto progres pengerjaan, bukti serah terima & multi-status",
    ],
  },
  akhir: {
    judul:
      "Anda Fokus Melayani Pelanggan. Biarkan Gerailo Menjaga Kerapian & Hitungan Usaha Anda.",
  },
} as const;

export const FOOTER = {
  hak: "© 2026 Gerailo. Pendamping Operasional, Kredibilitas & Keuangan UMKM.",
  tautan: [
    { label: "Kebijakan Privasi", to: TAUTAN.privasi },
    { label: "Syarat Layanan", to: TAUTAN.syarat },
  ],
} as const;
