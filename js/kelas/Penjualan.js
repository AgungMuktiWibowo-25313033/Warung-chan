"use strict";

// ---------- Rincian dan transaksi penjualan (kasir) ----------
class DetailPenjualan {
  constructor(barang, jumlah, hargaJual, hargaBeli) {
    this.barang = barang;
    this.jumlah = jumlah;
    this.hargaJual = hargaJual; // harga saat transaksi
    this.hargaBeli = hargaBeli; // modal saat transaksi, untuk laba kotor
  }
  subtotal() { return this.jumlah * this.hargaJual; }
  labaKotor() { return (this.hargaJual - this.hargaBeli) * this.jumlah; }
}
class Penjualan {
  constructor(id, noNota, pengguna, tanggal, detail, bayar) {
    this.id = id;
    this.noNota = noNota;
    this.pengguna = pengguna;
    this.tanggal = tanggal;
    this.detail = detail;
    this.bayar = bayar;
    this.status = "selesai"; // "selesai" atau "batal"
  }
  total() { return this.detail.reduce((t, d) => t + d.subtotal(), 0); }
  kembalian() { return this.bayar - this.total(); }
  labaKotor() { return this.detail.reduce((t, d) => t + d.labaKotor(), 0); }
  jumlahItem() { return this.detail.reduce((t, d) => t + d.jumlah, 0); }
}
