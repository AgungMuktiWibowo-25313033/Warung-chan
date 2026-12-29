"use strict";

// ---------- Data awal warung ----------
// Angka stok dan transaksi di bawah ini contoh supaya semua fitur
// langsung bisa dicoba dan didemokan.
const sistem = new ManajemenStok();

const kategoriSembako = new Kategori(sistem.idBaru(), "Sembako");
const kategoriMinuman = new Kategori(sistem.idBaru(), "Minuman");
const kategoriMakanan = new Kategori(sistem.idBaru(), "Makanan Ringan");
const kategoriRumah = new Kategori(sistem.idBaru(), "Kebutuhan Rumah");
const kategoriBumbu = new Kategori(sistem.idBaru(), "Bumbu Dapur");
sistem.daftarKategori.push(kategoriSembako, kategoriMinuman, kategoriMakanan, kategoriRumah, kategoriBumbu);

const pemasokAgen = new Pemasok(sistem.idBaru(), "Agen Sembako Makmur", "0812-3456-7890", "Jl. Pasar Tugu No. 12");
const pemasokDistributor = new Pemasok(sistem.idBaru(), "Distributor Sinar Abadi", "0813-9876-5432", "Kawasan pergudangan blok C4");
const pemasokPasar = new Pemasok(sistem.idBaru(), "Pasar Tradisional (kulakan sendiri)", "", "Pasar pagi, lapak Bu Ratna");
const pemasokRoti = new Pemasok(sistem.idBaru(), "Sales Roti Keliling", "0857-1122-3344", "Datang tiap Senin dan Kamis");
sistem.daftarPemasok.push(pemasokAgen, pemasokDistributor, pemasokPasar, pemasokRoti);

const akunPemilik = new Pengguna(sistem.idBaru(), "Pak Chan", "pemilik", "warung123", "pemilik");
const akunPenjaga = new Pengguna(sistem.idBaru(), "Sari", "penjaga", "warung123", "penjaga");
sistem.daftarPengguna.push(akunPemilik, akunPenjaga);

// [nama, kategori, stok awal, satuan, harga beli, harga jual, stok minimum]
const dataBarangAwal = [
  ["Beras Premium 5 kg",     kategoriSembako, 14,  "pcs",     62000, 68000, 8],
  ["Minyak Goreng 2 liter",  kategoriSembako, 6,   "botol",   34000, 38000, 6],
  ["Gula Pasir 1 kg",        kategoriSembako, 10,  "kg",      14500, 16500, 10],
  ["Telur Ayam 1 kg",        kategoriSembako, 10,  "kg",      26000, 29000, 10],
  ["Tepung Terigu 1 kg",     kategoriBumbu,   15,  "bungkus", 10500, 12500, 5],
  ["Kecap Manis 520 ml",     kategoriBumbu,   6,   "botol",   19500, 22000, 5],
  ["Garam Dapur 500 gr",     kategoriBumbu,   40,  "bungkus",  3500,  5000, 10],
  ["Mie Instan Goreng",      kategoriMakanan, 134, "bungkus",  2900,  3500, 30],
  ["Biskuit Kelapa",         kategoriMakanan, 14,  "bungkus",  6500,  8000, 8],
  ["Roti Tawar",             kategoriMakanan, 0,   "bungkus", 12000, 15000, 4],
  ["Kopi Sachet (renteng)",  kategoriMinuman, 15,  "renteng", 11000, 13000, 15],
  ["Teh Celup Isi 25",       kategoriMinuman, 14,  "bungkus",  7500,  9500, 5],
  ["Susu UHT Coklat 200 ml", kategoriMinuman, 12,  "pcs",      5200,  6500, 12],
  ["Air Mineral 600 ml",     kategoriMinuman, 60,  "botol",    2200,  3000, 12],
  ["Sabun Mandi Batang",     kategoriRumah,   32,  "pcs",      3800,  5000, 10],
  ["Deterjen Bubuk 800 gr",  kategoriRumah,   9,   "bungkus", 18500, 21000, 6],
  ["Sampo Sachet (renteng)", kategoriRumah,   20,  "renteng",  9500, 12000, 8]
];
for (const d of dataBarangAwal) {
  const barang = new Barang(sistem.kodeBarangBaru(), d[0], d[1].id, d[2], d[3], d[4], d[5], d[6]);
  sistem.daftarBarang.push(barang);
}
function barangKode(kode) { return sistem.cariBarang(kode); }
function hariLalu(n, jam, menit) {
  const t = new Date();
  t.setDate(t.getDate() - n);
  t.setHours(jam, menit || 15, 0, 0);
  return t;
}
function hariDepan(n) {
  const t = new Date();
  t.setDate(t.getDate() + n);
  t.setHours(0, 0, 0, 0);
  return t;
}

// Riwayat contoh beberapa hari terakhir, dicatat lewat metode yang sama
// dengan yang dipakai tombol di halaman, jadi mutasi stoknya ikut tercatat.
sistem.penggunaAktif = akunPemilik;
for (const b of sistem.daftarBarang) {
  if (b.stok > 0) {
    sistem.catatMutasi(b, "masuk", b.stok, "Stok awal saat sistem mulai dipakai", b.kode, hariLalu(7, 8, 0));
  }
}
sistem.mutasiStok.reverse(); // stok awal paling lama, urutan mutasi tetap terbaru di atas

sistem.catatPembelian(pemasokPasar, barangKode("BRG003"), 20, 14500, null, hariLalu(3, 6, 30));
sistem.penggunaAktif = akunPenjaga;
sistem.catatPenjualan([{ barang: barangKode("BRG016"), jumlah: 9 }], 200000, hariLalu(3, 15, 10));
sistem.catatPembelian(pemasokDistributor, barangKode("BRG002"), 12, 34000, hariDepan(180), hariLalu(2, 9, 0));
sistem.catatPembelian(pemasokDistributor, barangKode("BRG006"), 6, 19500, hariLalu(2, 0, 0), hariLalu(2, 9, 5));
sistem.catatPenjualan([{ barang: barangKode("BRG011"), jumlah: 4 }], 100000, hariLalu(2, 11, 20));
sistem.penggunaAktif = akunPemilik;
sistem.catatPembelian(pemasokAgen, barangKode("BRG001"), 10, 62000, null, hariLalu(1, 7, 0));
sistem.catatPembelian(pemasokDistributor, barangKode("BRG013"), 24, 5200, hariDepan(12), hariLalu(1, 9, 30));
sistem.catatPembelian(pemasokDistributor, barangKode("BRG009"), 12, 6500, hariDepan(25), hariLalu(1, 9, 35));
sistem.catatPembelian(pemasokRoti, barangKode("BRG010"), 10, 12000, hariDepan(4), hariLalu(1, 10, 0));
sistem.penggunaAktif = akunPenjaga;
sistem.catatPenjualan([{ barang: barangKode("BRG014"), jumlah: 12 }], 50000, hariLalu(1, 16, 5));
sistem.catatPenjualan(
  [{ barang: barangKode("BRG004"), jumlah: 6 }, { barang: barangKode("BRG010"), jumlah: 4 }],
  250000, hariLalu(0, 8, 10));
sistem.catatPenjualan(
  [{ barang: barangKode("BRG008"), jumlah: 14 }, { barang: barangKode("BRG011"), jumlah: 3 }],
  100000, hariLalu(0, 10, 25));
sistem.catatPenjualan([{ barang: barangKode("BRG013"), jumlah: 5 }], 50000, hariLalu(0, 13, 40));
sistem.logout();
