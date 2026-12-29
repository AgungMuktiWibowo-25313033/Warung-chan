"use strict";

// ---------- Rincian dan transaksi penjualan (kasir) ----------
class DetailPenjualan {
  // >>> CONSTRUCTOR: constructor()
  constructor(barang, jumlah, hargaJual, hargaBeli) {
    this.barang = barang;
    this.jumlah = jumlah;
    this.hargaJual = hargaJual; // harga saat transaksi
    this.hargaBeli = hargaBeli; // modal saat transaksi, untuk laba kotor
  }
  // >>> METHOD: subtotal()
  subtotal() { return this.jumlah * this.hargaJual; }
  // >>> METHOD: labaKotor()
  labaKotor() { return (this.hargaJual - this.hargaBeli) * this.jumlah; }
}
class Penjualan {
  // >>> CONSTRUCTOR: constructor()
  constructor(id, noNota, pengguna, tanggal, detail, bayar) {
    this.id = id;
    this.noNota = noNota;
    this.pengguna = pengguna;
    this.tanggal = tanggal;
    this.detail = detail;
    this.bayar = bayar;
    this.status = "selesai"; // "selesai" atau "batal"
  }
  // >>> METHOD: total()
  total() { return this.detail.reduce((t, d) => t + d.subtotal(), 0); }
  // >>> METHOD: kembalian()
  kembalian() { return this.bayar - this.total(); }
  // >>> METHOD: labaKotor()
  labaKotor() { return this.detail.reduce((t, d) => t + d.labaKotor(), 0); }
  // >>> METHOD: jumlahItem()
  jumlahItem() { return this.detail.reduce((t, d) => t + d.jumlah, 0); }
}
