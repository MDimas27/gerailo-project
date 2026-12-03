// Konten legal PDP — sumber tunggal untuk /privasi dan /syarat (Task ① W4-LEGAL-PDP).
// ACC founder 3 Des 2026. Jujur sesuai realitas sistem: TANPA janji SLA/fitur
// yang belum ada; platform tidak pernah memegang dana pembeli (rules/00 §12).
export type BagianLegal = { judul: string; isi: string[] };

export const TANGGAL_BERLAKU = "3 Desember 2026";
export const TANGGAL_PERBARUAN = "3 Desember 2026";

// No. WA bisnis final (ACC founder 3 Des 2026). Guard test menolak placeholder.
export const KONTAK_WA_NOMOR = "+62-812-9809-7861";
export const KONTAK_KONTROL_DATA = `Kontak perlindungan data: WhatsApp ${KONTAK_WA_NOMOR} (tim Gerailo; respons ≤1×24 jam pada hari kerja).`;

export const KONTEN_PRIVASI: BagianLegal[] = [
  {
    judul: "Tentang kebijakan ini",
    isi: [
      "Kebijakan ini menjelaskan data apa yang diproses aplikasi Gerailo, untuk apa, dan bagaimana hakmu sebagai subjek data sesuai Undang-Undang Pelindungan Data Pribadi (UU PDP No. 27/2022).",
      "Kebijakan ini berlaku sejak 3 Desember 2026 dan berlaku untuk penjual (pemilik akun Gerailo) serta pengunjung halaman publik seperti katalog toko.",
    ],
  },
  {
    judul: "Siapa yang bertanggung jawab",
    isi: [
      "Gerailo mengelola aplikasi dan infrastrukturnya, serta memproses data sebatas menjalankan layanan.",
      "Pemilik akun (penjual) bertanggung jawab atas data usahanya dan atas data pribadi pelanggan yang diinput ke dalam usahanya, termasuk memastikan pemrosesan itu sah. Gerailo bertindak sebagai platform yang membantu pencatatan dan penyimpanan, bukan sebagai pengguna data usahamu untuk tujuan lain.",
      "Pertanyaan atau permintaan terkait data pribadi dikirim ke kontak di bagian akhir kebijakan ini.",
    ],
  },
  {
    judul: "Data yang kami proses",
    isi: [
      "Data akun: alamat email yang dipakai masuk (dengan kode sekali pakai atau tautan akses).",
      "Data profil usaha: nama usaha, jenis usaha, metode pembayaran, deskripsi singkat, dan logo.",
      "Data identitas toko publik: nama toko, kontak atau nomor WhatsApp, alamat singkat, deskripsi, dan logo yang ditampilkan di katalog publik dan halaman transaksi.",
      "Data produk: nama, kategori, varian, alias, harga dan harga promo, harga pokok (hanya internal), batas stok minimum, serta foto produk (maksimal 3).",
      "Data pesanan: nomor pesanan, isi pesanan, jumlah, biaya kirim, status, dan catatan yang kamu tulis.",
      "Data pembayaran manual: catatan pembayaran dan bukti transfer (foto) yang diunggah pembeli untuk diperiksa dan dikonfirmasi oleh penjual.",
      "Data pelanggan: nama dan nomor telepon pelanggan, untuk kemudahan pencatatan pesanan dan riwayat.",
      "Data keuangan internal: jurnal akuntansi dan laporan yang dibangun dari pesanan.",
      "Pengaturan katalog: slug (alamat katalog) dan status aktif atau tidak aktif.",
      "Data teknis: log pemakaian dan statistik seperti dijelaskan di bagian berbagi dengan pihak ketiga.",
    ],
  },
  {
    judul: "Data yang TIDAK kami proses atau tampilkan",
    isi: [
      "Gerailo tidak menerima, menyimpan, atau mengalirkan dana pembeli. Pembayaran dilakukan langsung dari pembeli ke rekening atau QRIS milik penjual, atau tunai saat kirim (COD). Konfirmasi pembayaran dilakukan oleh penjual.",
      "Harga pokok penjualan dan angka stok tidak pernah tampil di halaman publik.",
      "Halaman transaksi pembeli tidak menampilkan nomor telepon atau alamat lengkap; data tersebut ditulis samar.",
    ],
  },
  {
    judul: "Dasar pemrosesan",
    isi: [
      "Persetujuan: saat membuat akun, mengunggah foto, dan mengaktifkan katalog publik.",
      "Pelaksanaan perjanjian layanan: memproses data yang diperlukan agar layanan berjalan (pesanan, pembayaran manual, laporan).",
      "Kepentingan yang sah: keamanan layanan dan perbaikan kualitas produk.",
    ],
  },
  {
    judul: "Berbagi dengan pihak ketiga",
    isi: [
      "Gerailo memakai penyedia layanan berikut; masing-masing hanya menerima data yang diperlukan:",
      "Supabase — penyimpanan basis data, autentikasi, dan penyimpanan berkas (foto produk, logo, bukti pembayaran).",
      "Cloudflare — infrastruktur aplikasi dan jaringan (hosting, proteksi lalu lintas).",
      "WhatsApp/Meta — pembeli menghubungi penjual melalui WhatsApp; isi percakapan berada di WhatsApp, bukan di Gerailo.",
      "Penyedia layanan AI pihak ketiga — bila penjual memakai bantuan AI di Smart Paste, teks pesanan dikirim ke penyedia tersebut untuk dibantu terjemahkan menjadi draf pesanan; proses teks pesanan terjadi di pihak ketiga. Hasil AI selalu dikonfirmasi manusia sebelum disimpan, sehingga tidak ada data yang tersimpan tanpa tinjauan penjual.",
      "PostHog — statistik anonim kunjungan katalog (bila fitur statistik diaktifkan).",
      "Sentry — log galat aplikasi untuk perbaikan cepat (bila diaktifkan).",
    ],
  },
  {
    judul: "Halaman publik dan pembeli",
    isi: [
      "Katalog toko (/toko/...) menampilkan nama toko, produk, foto, harga, dan kontak yang penjual isi.",
      "Pembeli dapat melaporkan pembayaran berupa catatan dan foto bukti; laporan ini dilihat oleh penjual untuk dikonfirmasi dan tidak pernah mengubah data transaksi secara langsung.",
      "Halaman transaksi diakses lewat tautan acak yang hanya dibagikan kepada pembeli terkait oleh penjual.",
    ],
  },
  {
    judul: "Penyimpanan dan keamanan",
    isi: [
      "Data dikirim terenkripsi (HTTPS).",
      "Data setiap usaha diisolasi: akses ke data dibatasi per usaha di tingkat basis data (row-level security).",
      "Foto disimpan di penyimpanan berkas dengan aturan akses terbatas; bukti pembayaran hanya bisa dibaca oleh penjual terkait.",
      "Halaman pembeli memakai tautan acak yang panjang, dan ada pembatasan laju permintaan untuk mencegah penyalahgunaan.",
    ],
  },
  {
    judul: "Berapa lama data disimpan",
    isi: [
      "Data usaha disimpan selama akun aktif.",
      "Catatan jurnal keuangan bersifat permanen: koreksi dilakukan lewat entri koreksi (reversi), sesuai kaidah akuntansi, bukan penghapusan.",
      "Bila akun dihapus atas permintaan, data usaha dan foto publik dihapus; catatan pembukuan dipertahankan sepanjang diwajibkan ketentuan pembukuan yang berlaku.",
    ],
  },
  {
    judul: "Hak subjek data (UU PDP No. 27/2022)",
    isi: [
      "Kamu berhak: mengakses dan memperoleh salinan data pribadi; meminta perbaikan data yang tidak akurat; meminta penghapusan data; meminta pembatasan pemrosesan; menarik persetujuan; mengajukan keberatan atas pemrosesan tertentu, termasuk keberatan atas pemrosesan otomatis; serta memperoleh akses data secara umum (portabilitas data).",
      "Gerailo tidak membuat keputusan hukum yang berdampak signifikan secara otomatis tentangmu.",
      "Untuk memakai hak di atas, hubungi kontak di bagian akhir kebijakan ini; permintaan diproses dalam waktu yang wajar.",
    ],
  },
  {
    judul: "Cookie dan penyimpanan lokal",
    isi: [
      "Gerailo menyimpan sesi masuk dan preferensi tampilan di penyimpanan browser (localStorage) agar layanan berjalan.",
      "Tidak ada iklan atau pelacak pihak ketiga selain statistik yang disebut di bagian berbagi dengan pihak ketiga.",
    ],
  },
  {
    judul: "Anak di bawah umur",
    isi: [
      "Layanan ditujukan untuk pemilik usaha yang cakap secara hukum dan tidak ditujukan untuk anak di bawah umur sebagai pemilik akun.",
    ],
  },
  {
    judul: "Perubahan kebijakan",
    isi: [
      "Bila kebijakan ini berubah, perubahan diumumkan di aplikasi dan tanggal perbaruan di bagian atas halaman diperbarui.",
      "Lanjut menggunakan layanan setelah perubahan berarti menyetujui versi terbaru.",
    ],
  },
  {
    judul: "Kontak",
    isi: [
      KONTAK_KONTROL_DATA,
      "Topik yang bisa dikirim: pertanyaan kebijakan, permintaan hak subjek data, dan keluhan pemrosesan data.",
    ],
  },
];

export const KONTEN_SYARAT: BagianLegal[] = [
  {
    judul: "Tentang syarat ini",
    isi: [
      "Dengan memakai Gerailo, kamu menyetujui syarat layanan ini. Syarat berlaku sejak 3 Desember 2026.",
    ],
  },
  {
    judul: "Definisi",
    isi: [
      "Gerailo: aplikasi pencatatan penjualan untuk penjual UMKM yang menjual via WhatsApp.",
      "Penjual: pemilik akun Gerailo yang mengelola usahanya di aplikasi.",
      "Pembeli: orang yang memesan produk penjual dan membuka halaman publik (katalog toko atau halaman transaksi ber-token).",
    ],
  },
  {
    judul: "Status layanan: fase pilot",
    isi: [
      "Layanan berada pada fase pilot: akses terbatas dan akun diaktifkan oleh tim Gerailo.",
      "Fitur dapat berubah dan perubahannya diumumkan di aplikasi. Biaya dan paket berlaku sesuai pengumuman resmi di aplikasi.",
      "Selama fase pilot, layanan disediakan sebagaimana adanya; belum ada jaminan ketersediaan tertentu. Kami berkomitmen memperbaiki masalah secepat yang kami bisa.",
    ],
  },
  {
    judul: "Akun dan keamanan",
    isi: [
      "Penjual bertanggung jawab menjaga akses ke email dan perangkat yang dipakai masuk.",
      "Satu akun untuk satu pemilik usaha; jangan membagikan akun kepada orang lain.",
      "Laporkan dugaan akses tanpa izin segera ke kontak di bagian akhir.",
    ],
  },
  {
    judul: "Tanggung jawab penjual",
    isi: [
      "Penjual bertanggung jawab atas keakuratan harga, stok, dan isi katalognya.",
      "Penjual bertanggung jawab atas data pribadi pelanggan yang diinput ke dalam usahanya dan atas pemenuhan kewajiban hukum usaha (perizinan, pajak). Gerailo bertindak sebagai platform pencatatan.",
      "Konten yang diunggah (nama produk, foto, deskripsi) adalah milik dan tanggung jawab penjual.",
    ],
  },
  {
    judul: "Pesanan dan pembayaran",
    isi: [
      "Pembayaran dilakukan langsung antara pembeli dan penjual: transfer ke rekening atau QRIS milik penjual, atau tunai saat pengiriman (COD).",
      "Gerailo tidak menerima, menyimpan, atau mengalirkan dana pembeli, dan bukan penjamin transaksi.",
      "Konfirmasi pembayaran dilakukan oleh penjual melalui aplikasi.",
    ],
  },
  {
    judul: "Katalog publik",
    isi: [
      "Katalog hanya menampilkan produk aktif yang penjual pilih untuk ditayangkan.",
      "Dilarang menayangkan barang atau jasa yang melanggar hukum.",
      "Bila ada pelanggaran, Gerailo dapat menonaktifkan katalog atau akun terkait; pemberitahuan diberikan terlebih dahulu bila memungkinkan.",
    ],
  },
  {
    judul: "Kuota dan batas layanan",
    isi: [
      "Kuota pemakaian berlaku sesuai pengaturan layanan pada fase pilot dan dapat berubah dengan pemberitahuan di aplikasi.",
    ],
  },
  {
    judul: "Ketersediaan layanan",
    isi: [
      "Layanan disediakan sebagaimana adanya pada fase pilot. Pemeliharaan atau kegagalan infrastruktur dapat membuat layanan sementara tidak tersedia; kami usahakan pemulihan segera.",
    ],
  },
  {
    judul: "Pengakhiran",
    isi: [
      "Penjual dapat berhenti memakai layanan kapan saja.",
      "Data usaha dapat diekspor (misalnya laporan CSV) sebelum berhenti; penghapusan data mengikuti Kebijakan Privasi.",
    ],
  },
  {
    judul: "Pembatasan tanggung jawab",
    isi: [
      "Gerailo tidak bertanggung jawab atas kerugian tidak langsung yang timbul dari pemakaian layanan.",
      "Bila mulai ada biaya layanan, total tanggung jawab Gerailo dibatasi pada biaya layanan yang telah dibayar untuk periode yang sedang berjalan.",
    ],
  },
  {
    judul: "Hukum yang berlaku",
    isi: [
      "Syarat ini tunduk pada hukum Republik Indonesia.",
      "Sengketa diselesaikan dengan musyawarah terlebih dahulu.",
    ],
  },
  {
    judul: "Perubahan syarat",
    isi: [
      "Perubahan syarat diumumkan di aplikasi sebelum berlaku; tanggal perbaruan di bagian atas halaman ikut diperbarui.",
      "Lanjut menggunakan layanan setelah perubahan berarti menerima versi terbaru.",
    ],
  },
  {
    judul: "Kontak dan tautan",
    isi: [
      KONTAK_KONTROL_DATA,
      "Kebijakan Privasi tersedia di halaman /privasi.",
    ],
  },
];
