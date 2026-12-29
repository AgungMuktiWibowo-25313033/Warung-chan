"use strict";

// ---------- Kelas Barang: atribut dan aturannya jadi satu (enkapsulasi) ----------
class Barang {
  // >>> CONSTRUCTOR: constructor()
  constructor(kode, nama, kategoriId, stok, satuan, hargaBeli, hargaJual, stokMinimum) {
    this.kode = kode;
    this.nama = nama;
    this.kategoriId = kategoriId;
    this.stok = stok;
    this.satuan = satuan;
    this.hargaBeli = hargaBeli;
    this.hargaJual = hargaJual;
    this.stokMinimum = stokMinimum;
    this.aktif = true; // barang lama dinonaktifkan, tidak dihapus
  }
  // >>> METHOD: tambahStok()
  tambahStok(jumlah) { this.stok += jumlah; }
  // >>> METHOD: kurangiStok()
  kurangiStok(jumlah) {
    if (jumlah > this.stok) return false; // aturan: stok tidak boleh negatif
    this.stok -= jumlah;
    return true;
  }
  // >>> METHOD: statusStok()
  statusStok() {
    if (!this.aktif) return "nonaktif";
    if (this.stok === 0) return "habis";
    if (this.stok <= this.stokMinimum) return "menipis";
    return "aman";
  }
  // >>> METHOD: nilaiPersediaan()
  nilaiPersediaan() { return this.stok * this.hargaBeli; }
}
