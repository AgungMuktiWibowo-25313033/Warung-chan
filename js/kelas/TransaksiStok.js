"use strict";

// ---------- Kelas TransaksiStok: satu catatan mutasi stok ----------
// jenis: "masuk", "keluar", "penyesuaian", "batal"
// jumlah bertanda: positif menambah stok, negatif mengurangi
class TransaksiStok {
  // >>> CONSTRUCTOR: constructor()
  constructor(id, tanggal, barang, pengguna, jenis, jumlah, stokAkhir, keterangan, referensi) {
    this.id = id;
    this.tanggal = tanggal;
    this.barang = barang;
    this.pengguna = pengguna;
    this.jenis = jenis;
    this.jumlah = jumlah;
    this.stokAkhir = stokAkhir;
    this.keterangan = keterangan;
    this.referensi = referensi || "";
  }
  // >>> METHOD: labelJenis()
  labelJenis() {
    return { masuk: "Barang masuk", keluar: "Terjual", penyesuaian: "Penyesuaian", batal: "Pembatalan" }[this.jenis];
  }
  // >>> METHOD: tandaJumlah()
  tandaJumlah() { return (this.jumlah > 0 ? "+" : "") + this.jumlah; }
}
