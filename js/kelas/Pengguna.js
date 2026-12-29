"use strict";

// ---------- Kelas Pengguna: pemilik dan penjaga warung ----------
class Pengguna {
  constructor(id, nama, username, password, peran) {
    this.id = id;
    this.nama = nama;
    this.username = username;
    this.password = password;
    this.peran = peran; // "pemilik" atau "penjaga"
    this.aktif = true;
  }
  labelPeran() { return this.peran === "pemilik" ? "Pemilik" : "Penjaga warung"; }
  apakahPemilik() { return this.peran === "pemilik"; }
}
