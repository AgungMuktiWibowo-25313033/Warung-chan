"use strict";

// ---------- Kelas Pemasok ----------
class Pemasok {
  // >>> CONSTRUCTOR: constructor()
  constructor(id, nama, telepon, alamat) {
    this.id = id;
    this.nama = nama;
    this.telepon = telepon || "";
    this.alamat = alamat || "";
  }
}
