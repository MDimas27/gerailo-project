import { Link } from "react-router";
import {
  ArrowRight,
  BadgeCheck,
  Calculator,
  Check,
  CheckCircle2,
  FileText,
  Inbox,
  Lightbulb,
  Link2,
  MessageCircle,
  Package,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Store,
  Wallet,
} from "lucide-react";

// Modul 4 Fase 0 — Landing v4 (/mulai), statis tanpa query/DB.
// SSoT visual: design/stitch/landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm/code.html.
// Copy mengikuti kontrak ACC plan §Kontrak copy (OPSI B: "Segera hadir" tanpa angka).
const IKON = {
  arrow_forward: ArrowRight,
  verified: BadgeCheck,
  check_circle: CheckCircle2,
  check: Check,
  workspace_premium: Sparkles,
  calculate: Calculator,
  psychology_alt: Lightbulb,
  verified_user: ShieldCheck,
  inbox_customize: Inbox,
  tune: SlidersHorizontal,
  storefront: Store,
  link: Link2,
  chat: MessageCircle,
  wallet: Wallet,
  description: FileText,
  package: Package,
} as const;

type NamaIkon = keyof typeof IKON;

function Ikon({ nama, className }: { nama: NamaIkon; className?: string }) {
  const Icon = IKON[nama];
  return <Icon data-icon={nama} aria-hidden="true" className={className ?? "h-4 w-4"} />;
}

function LencanaSegera() {
  return (
    <span
      data-landing="segera-hadir"
      className="inline-flex shrink-0 items-center rounded-full bg-secondary-container px-2.5 py-1 text-[11px] font-semibold text-primary"
    >
      Segera hadir
    </span>
  );
}

const MASALAH = [
  {
    ikon: "psychology_alt" as NamaIkon,
    warna: "bg-tertiary-fixed text-tertiary",
    judul: "Takut Salah Hitung HPP & Uang Tercampur",
    isi: "Orang awam sering ragu memulai karena bingung memisahkan uang modal, ongkos bahan, dan keuntungan. Akhirnya jualan terasa ramai, tapi saldo di rekening tetap tipis.",
  },
  {
    ikon: "verified_user" as NamaIkon,
    warna: "bg-secondary-container text-primary",
    judul: 'Pembeli Ragu Karena Terlihat "Kurang Resmi"',
    isi: "Kirim daftar harga lewat teks panjang atau foto berantakan di chat membuat calon pembeli ragu transfer DP—apalagi untuk order pertama kali atau pesanan bernilai besar.",
  },
  {
    ikon: "inbox_customize" as NamaIkon,
    warna: "bg-surface-container text-primary",
    judul: "Operasional Keteteran & Tagihan Terlupa",
    isi: 'Pesanan tertimbun chat lain, lupa siapa yang baru bayar DP dan siapa yang COD, serta habis waktu membalas pertanyaan "kak, pesanan saya sudah sampai mana?".',
  },
];

const PERBANDINGAN = [
  {
    nomor: "1. Keuangan & HPP",
    judul: "Hitung Modal & Laba",
    sebelum:
      "Takut rugi saat kasih diskon atau terima order karena tidak tahu HPP pasti. Catatan uang masuk & piutang sering tercecer di chat.",
    sesudah:
      "HPP & estimasi laba dihitung otomatis tiap order selesai. Catat uang masuk & piutang langsung dari HP—cocok untuk pemula & pekerja mandiri.",
  },
  {
    nomor: "2. Kredibilitas",
    judul: "Kepercayaan Pembeli",
    sebelum:
      "Pembeli ragu karena transaksi hanya berupa chat polos tanpa katalog, tanpa rincian tagihan rapi, dan harus tanya manual progresnya.",
    sesudah:
      "Usaha langsung punya katalog publik, halaman transaksi resmi, & link tracking tanpa login lengkap dengan foto progres dan bukti serah terima.",
    badgeSesudah: true,
  },
  {
    nomor: "3. Operasional",
    judul: "Pesanan & Progres",
    sebelum:
      "Order menumpuk di chat WA, salah catat detail pesanan, dan lupa urutan pengerjaan karena tidak ada daftar kerja yang terstruktur.",
    sesudah:
      "Salin chat WA ke Smart Paste → draft order jadi dalam hitungan detik. Status pengerjaan berjalan bertahap rapi hingga bukti serah terima.",
    badgeSesudah: true,
  },
  {
    nomor: "4. Pembayaran",
    judul: "DP, COD & Piutang",
    sebelum:
      "Sering lupa menagih sisa pelunasan setelah barang dikirim atau pesanan selesai karena catatan DP terselip di galeri bukti transfer.",
    sesudah:
      "Status Belum Bayar, DP Masuk, COD, & Lunas terpantau jelas. Total piutang yang masih harus ditagih selalu tampil di beranda.",
  },
];

const PILAR = [
  {
    badge: "Pilar 1 • Keuangan Tanpa Pusing",
    ikon: "calculate" as NamaIkon,
    judul: "Pencatatan Keuangan & HPP untuk Orang Awam",
    isi: "Anda cukup isi harga jual dan modal awal sekali saja. Setiap transaksi masuk atau pelunasan DP, Gerailo otomatis memisahkan omzet, modal, piutang, dan estimasi laba (sebelum pajak & biaya yang belum tercatat)—siap diekspor ke CSV kapan saja.",
    bawah: "Cocok untuk pekerja mandiri & pemula",
    badgeSekunder: "bg-secondary-container text-primary",
  },
  {
    badge: "Pilar 2 • Wajah Usaha Profesional",
    ikon: "workspace_premium" as NamaIkon,
    judul: "Katalog, Transaksi & Tracking Sekelas Brand",
    isi: "Tingkatkan kepercayaan pembeli sejak klik pertama. Bagikan katalog gerailo.com/toko/... di bio media sosial, berikan halaman detail transaksi resmi, dan kirim link tracking tanpa login agar klien tenang memantau progresnya.",
    bawah: "Pembeli tidak perlu instal aplikasi",
    badgeSekunder: "bg-tertiary-fixed text-tertiary",
  },
  {
    badge: "Pilar 3 • Operasional Rapi & Luwes",
    ikon: "tune" as NamaIkon,
    judul: "Kelola Pesanan & Pengerjaan Bertahap dalam Satu Pintu",
    isi: "Ubah chat WA jadi pesanan dalam hitungan detik lewat Smart Paste. Alur pengerjaan dijaga berurutan agar tidak meloncat, tetap luwes dengan status bayar terpisah (COD/DP), foto progres, dan bukti serah terima resmi.",
    bawah: "Plus foto progres & bukti serah terima",
    badgeSekunder: "bg-tertiary-fixed text-tertiary",
    workMode: true,
  },
];

const CONTOH_ALUR = [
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
];

export function MulaiPage() {
  return (
    <main data-landing="landing" className="min-h-dvh bg-background text-on-surface">
      {/* Header sticky + nav anchor + CTA */}
      <header
        data-landing="header"
        className="sticky top-0 z-50 border-b border-border bg-surface/95 backdrop-blur-xl"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link data-landing="brand" to="/mulai" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-container text-on-primary shadow-sm">
              <Ikon nama="storefront" className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0">
              <span className="block text-lg font-bold leading-none tracking-tight text-on-surface">
                Gerailo
              </span>
              <span className="hidden text-[11px] font-medium text-text-secondary sm:block">
                Pendamping Usaha UMKM & Pekerja Mandiri
              </span>
            </span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-on-surface-variant md:flex">
            <a className="transition-colors hover:text-primary" href="#akar-masalah">
              Kenapa Gerailo
            </a>
            <a className="transition-colors hover:text-primary" href="#sebelum-sesudah">
              Sebelum & Sesudah
            </a>
            <a className="transition-colors hover:text-primary" href="#pilar-solusi">
              Kredibilitas & Keuangan
            </a>
            <a className="transition-colors hover:text-primary" href="#harga">
              Mulai Gratis
            </a>
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              data-landing="cta-masuk"
              to="/auth/login"
              className="hidden h-10 items-center rounded-xl px-4 text-sm font-semibold text-on-surface transition-colors hover:bg-surface-container-low sm:inline-flex"
            >
              Masuk
            </Link>
            <Link
              data-landing="cta-header"
              to="/auth/register"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary-container px-3 text-sm font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary sm:px-4"
            >
              Mulai Gratis
              <Ikon nama="arrow_forward" className="h-[18px] w-[18px]" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero + kredibilitas (contoh perhitungan statis) */}
      <section data-landing="hero" className="overflow-hidden border-b border-border bg-surface">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-20">
          <div className="space-y-6 lg:col-span-6">
            <p className="inline-flex items-center gap-2 rounded-full bg-secondary-container px-3.5 py-1.5 text-xs font-semibold text-primary">
              <Ikon nama="verified" className="h-4 w-4" />
              Untuk Pemula Usaha, Pekerja Mandiri & UMKM WhatsApp
            </p>
            <h1
              data-landing="hero-title"
              className="text-4xl font-extrabold leading-[1.13] tracking-tight text-on-surface lg:text-[46px]"
            >
              Mulai & Besarkan Usaha Tanpa Takut Salah Hitung, Tanpa Terlihat Kecil.
            </h1>
            <p
              data-landing="hero-sub"
              className="text-base leading-relaxed text-text-secondary lg:text-lg"
            >
              Tidak perlu jago akuntansi atau punya website mahal. Dari satu aplikasi ringan,
              Gerailo mengubah chat WhatsApp menjadi katalog rapi, halaman transaksi profesional,
              tracking order klien, sekaligus menghitung HPP & estimasi laba Anda secara otomatis.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                data-landing="cta-hero"
                to="/auth/register"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary-container px-6 text-base font-semibold text-on-primary shadow-md transition-all hover:bg-primary"
              >
                Mulai Gratis Sekarang
                <Ikon nama="arrow_forward" className="h-5 w-5" />
              </Link>
              <a
                data-landing="cta-lihat"
                href="#sebelum-sesudah"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-background px-5 text-base font-semibold text-on-surface transition-colors hover:bg-surface-container-low"
              >
                Lihat Perubahannya
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-text-secondary">
              <span className="flex items-center gap-1.5">
                <Ikon nama="check_circle" className="h-[18px] w-[18px] text-status-success" />
                Tanpa rumus Excel atau istilah akuntansi rumit
              </span>
              <span className="flex items-center gap-1.5">
                <Ikon nama="check_circle" className="h-[18px] w-[18px] text-status-success" />
                Pembayaran langsung ke rekeningmu
              </span>
            </div>
          </div>

          <div data-landing="kredibilitas" className="space-y-4 lg:col-span-6">
            <h2 className="text-lg font-bold text-on-surface">
              Satu Order Masuk <span aria-hidden="true">→</span> Dua Dampak Sekaligus Otomatis
            </h2>
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Contoh perhitungan
            </p>
            <div className="space-y-4 rounded-2xl border border-border bg-background p-5 shadow-xl lg:p-6">
              <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
                <span className="flex items-center gap-2 text-xs font-bold text-on-surface">
                  <Ikon nama="workspace_premium" className="h-[15px] w-[15px] text-primary" />
                  Yang Dilihat Pembeli Anda (Kredibel & Profesional)
                </span>
                <span className="rounded-full bg-secondary-container px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                  Halaman Publik
                </span>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                    <Ikon nama="link" className="h-[15px] w-[15px]" />
                    gerailo.com/t/a8f3x9k2
                  </span>
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-status-success">
                    <span className="h-2.5 w-2.5 rounded-full bg-status-success" />
                    Halaman Transaksi & Tracking
                  </span>
                </div>
                <p className="text-sm font-semibold text-on-surface">
                  Dapur Contoh • 2x Paket Nasi Box Premium
                </p>
                <p className="mt-1 text-xs text-text-secondary">
                  Status: Sedang Disiapkan • DP Lunas
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
                <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-primary">
                  <Ikon nama="calculate" className="h-[15px] w-[15px]" />
                  Yang Dihitungkan untuk Anda (Tanpa Bingung Rumus)
                </div>
                <div className="space-y-1.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-text-secondary">Harga Jual</span>
                    <span className="font-semibold tabular-nums text-on-surface">Rp450.000</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-text-secondary">Modal (HPP)</span>
                    <span className="font-semibold tabular-nums text-on-surface">Rp260.000</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-2">
                    <span className="font-semibold text-status-success">Estimasi Untung</span>
                    <span className="font-bold tabular-nums text-status-success">+Rp190.000</span>
                  </div>
                </div>
              </div>
              <p className="text-xs font-semibold text-text-secondary">Aman, Tidak Rugi</p>
            </div>
          </div>
        </div>
      </section>

      {/* Akar masalah */}
      <section id="akar-masalah" className="py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto mb-12 max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Akar Masalah di Lapangan
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-on-surface">
              Banyak Usaha Bagus Gagal Bertahan Bukan Karena Sepi Pembeli, Tapi Karena 3 Hal Ini
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-text-secondary">
              Entah Anda baru pertama kali mencoba berjualan, seorang pekerja lepas, atau pelaku
              UMKM yang sudah jalan—tiga ketakutan ini hampir selalu muncul.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {MASALAH.map((item) => (
              <article
                data-landing="masalah-card"
                key={item.judul}
                className="rounded-2xl border border-border bg-surface p-7 shadow-sm"
              >
                <div
                  className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${item.warna}`}
                >
                  <Ikon nama={item.ikon} className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-on-surface">{item.judul}</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-secondary">{item.isi}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Sebelum vs sesudah */}
      <section id="sebelum-sesudah" className="border-y border-border bg-surface py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Transformasi Usaha Anda
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-on-surface">
              Kendala Sebelum vs Ketenangan Sesudah Pakai Gerailo
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              Lihat bagaimana operasional harian, pencatatan uang, dan kepercayaan pelanggan
              berubah total tanpa perlu belajar sistem yang rumit.
            </p>
          </div>
          <div className="space-y-4">
            {PERBANDINGAN.map((row) => (
              <div className="grid items-stretch gap-4 md:grid-cols-12" key={row.nomor}>
                <div className="flex flex-col justify-center rounded-2xl border border-border bg-background p-5 md:col-span-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                    {row.nomor}
                  </p>
                  <p className="mt-1 text-base font-bold text-on-surface">{row.judul}</p>
                </div>
                <div
                  data-landing="sebelum"
                  className="rounded-2xl border border-status-danger/20 bg-status-danger/5 p-5 md:col-span-4"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-status-danger">
                    Sebelum
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-on-surface">{row.sebelum}</p>
                </div>
                <div
                  data-landing="sesudah"
                  className="rounded-2xl border border-primary/25 bg-secondary-container/25 p-5 md:col-span-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                      Sesudah Pakai Gerailo
                    </p>
                    {row.badgeSesudah ? <LencanaSegera /> : null}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-on-surface">{row.sesudah}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tiga pilar */}
      <section id="pilar-solusi" className="py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              3 Pilar Kenaikan Kelas UMKM
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-on-surface">
              Dirancang Agar Pemula Merasa Mampu, dan Klien Merasa Yakin
            </h2>
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            {PILAR.map((p) => (
              <article
                data-landing="pilar-card"
                key={p.judul}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-7 shadow-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${p.badgeSekunder}`}
                    >
                      <Ikon nama={p.ikon} className="h-[15px] w-[15px]" />
                      {p.badge}
                    </span>
                    {p.workMode ? <LencanaSegera /> : null}
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-on-surface">{p.judul}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-text-secondary">{p.isi}</p>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-xs font-semibold text-primary">
                  <span className="flex items-center gap-1.5">
                    <Ikon nama="check_circle" className="h-[18px] w-[18px]" />
                    {p.bawah}
                  </span>
                  {p.workMode ? <LencanaSegera /> : null}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Trust - Contoh Alur anonim */}
      <section data-landing="trust" className="border-y border-border bg-surface py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Contoh Skenario Penggunaan
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-on-surface">
              Bagaimana Gerailo Membantu Usaha Sehari-hari
            </h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {CONTOH_ALUR.map((item) => (
              <article
                data-landing="contoh-alur"
                key={item.label}
                className="space-y-4 rounded-2xl border border-border bg-background p-6"
              >
                <p className="text-sm leading-relaxed text-on-surface">“{item.kutipan}”</p>
                <div className="flex items-center gap-3 border-t border-border pt-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary-container text-primary">
                    <Ikon nama="chat" className="h-[18px] w-[18px]" />
                  </span>
                  <span>
                    <span className="block text-xs font-bold text-on-surface">{item.label}</span>
                    <span className="block text-[11px] text-text-secondary">
                      {item.keterangan}
                    </span>
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Paket & harga OPSI B - Segera hadir tanpa angka */}
      <section id="harga" className="py-16">
        <div className="mx-auto max-w-5xl space-y-12 px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Mulai Tanpa Beban
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-on-surface">
              Mulai Gratis untuk Usaha Pertama Anda
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              Pembayaran langsung ke rekeningmu. Rincian paket dan harga sedang disiapkan —
              Segera hadir.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <article
              data-landing="harga-starter"
              className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-7"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                    Starter • Untuk Memulai
                  </p>
                  <LencanaSegera />
                </div>
                <p className="mt-4 text-2xl font-extrabold text-on-surface">
                  Harga &amp; kuota: Segera hadir
                </p>
                <p className="mt-2 text-sm text-text-secondary">
                  Semua fondasi agar usaha terlihat profesional &amp; transaksi tercatat rapi sejak
                  hari pertama.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-on-surface">
                  {[
                    "Katalog Publik & Halaman Transaksi Resmi",
                    "Smart Paste WA & Link Tracking Tanpa Login",
                    "Catat Uang Masuk & Piutang COD/DP",
                    "Batas pemakaian & kuota AI — Segera hadir",
                  ].map((fitur) => (
                    <li className="flex items-start gap-2" key={fitur}>
                      <Ikon
                        nama="check"
                        className="mt-0.5 h-[18px] w-[18px] shrink-0 text-status-success"
                      />
                      <span>{fitur}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                data-landing="cta-starter"
                to="/auth/register"
                className="mt-7 flex h-11 w-full items-center justify-center rounded-xl border border-border bg-background text-sm font-semibold text-on-surface transition-colors hover:bg-surface-container-low"
              >
                Mulai Gratis
              </Link>
            </article>

            <article
              data-landing="harga-pro"
              className="relative flex flex-col justify-between rounded-2xl border-2 border-primary-container bg-surface p-7 shadow-md"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">
                    Pro Usaha • Siap Tumbuh
                  </p>
                  <LencanaSegera />
                </div>
                <p className="mt-4 text-2xl font-extrabold text-on-surface">
                  Harga &amp; kapasitas: Segera hadir
                </p>
                <p className="mt-2 text-sm text-text-secondary">
                  Paket untuk usaha yang butuh kapasitas lebih besar — Segera hadir.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-on-surface">
                  {[
                    "Hitung HPP & Laporan Estimasi Laba (Export CSV)",
                    "Kapasitas order & katalog lebih besar — Segera hadir",
                    "Foto progres pengerjaan, bukti serah terima & multi-status — Segera hadir",
                  ].map((fitur) => (
                    <li className="flex items-start gap-2" key={fitur}>
                      <Ikon
                        nama="check_circle"
                        className="mt-0.5 h-[18px] w-[18px] shrink-0 text-primary"
                      />
                      <span>{fitur}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                data-landing="cta-pro"
                aria-disabled="true"
                disabled
                className="mt-7 flex h-11 w-full cursor-not-allowed items-center justify-center rounded-xl bg-surface-container text-sm font-semibold text-on-surface-variant"
              >
                Pro — Segera hadir
              </button>
            </article>
          </div>

          <div className="flex flex-col items-center justify-between gap-6 rounded-2xl bg-primary-container p-8 text-on-primary shadow-lg md:flex-row lg:p-10">
            <div className="max-w-xl space-y-2 text-center md:text-left">
              <h2 className="text-2xl font-extrabold leading-tight lg:text-3xl">
                Anda Fokus Melayani Pelanggan. Biarkan Gerailo Menjaga Kerapian &amp; Hitungan
                Usaha Anda.
              </h2>
              <p data-landing="catatan-akhir" className="text-sm text-primary-fixed">
                Bisa langsung coba dengan data contoh
              </p>
            </div>
            <Link
              data-landing="cta-akhir"
              to="/auth/register"
              className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-surface px-6 text-sm font-bold text-primary shadow-sm transition-colors hover:bg-primary-fixed"
            >
              Buat Toko Pertama Anda
              <Ikon nama="arrow_forward" className="h-[18px] w-[18px]" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer legal */}
      <footer data-landing="footer" className="border-t border-border bg-surface py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-text-secondary sm:flex-row sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-container text-on-primary">
              <Ikon nama="storefront" className="h-4 w-4" />
            </span>
            <span className="font-bold text-on-surface">Gerailo</span>
          </div>
          <nav className="flex flex-wrap items-center justify-center gap-4">
            <Link className="transition-colors hover:text-primary" to="/privasi">
              Kebijakan Privasi
            </Link>
            <Link className="transition-colors hover:text-primary" to="/syarat">
              Syarat Layanan
            </Link>
          </nav>
          <p>© 2026 Gerailo. Pendamping Operasional, Kredibilitas &amp; Keuangan UMKM.</p>
        </div>
      </footer>
    </main>
  );
}
