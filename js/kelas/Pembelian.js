"use strict";

// ---------- Rincian dan transaksi pembelian (barang masuk) ----------
class DetailPembelian {
  constructor(barang, jumlah, hargaBeli, tglKedaluwarsa) {
    this.barang = barang;
    this.jumlah = jumlah;
    this.hargaBeli = hargaBeli;
    this.tglKedaluwarsa = tglKedaluwarsa || null; // Date atau null
    this.sudahDicek = false; // menutup peringatan kedaluwarsa
  }
  subtotal() { return this.jumlah * this.hargaBeli; }
}
class Pembelian {
  constructor(id, pemasok, pengguna, tanggal, detail) {
    this.id = id;
    this.pemasok = pemasok; // boleh null
    this.pengguna = pengguna;
    this.tanggal = tanggal;
    this.detail = detail;
    this.status = "selesai"; // "selesai" atau "batal"
  }
  total() { return this.detail.reduce((t, d) => t + d.subtotal(), 0); }
}
