"use strict";

// ---------- Kelas TransaksiStok: satu catatan mutasi stok ----------
// jenis: "masuk", "keluar", "penyesuaian", "batal"
// jumlah bertanda: positif menambah stok, negatif mengurangi
class TransaksiStok {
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
  labelJenis() {
    return { masuk: "Barang masuk", keluar: "Terjual", penyesuaian: "Penyesuaian", batal: "Pembatalan" }[this.jenis];
  }
  tandaJumlah() { return (this.jumlah > 0 ? "+" : "") + this.jumlah; }
}
