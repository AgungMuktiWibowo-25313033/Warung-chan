"use strict";

// ---------- Kelas induk Pengguna (inheritance) ----------
// Atribut dan perilaku umum semua akun ada di sini.
// Pemilik dan Penjaga mewarisi class ini dengan kata kunci extends.
class Pengguna {
  constructor(id, nama, username, password, peran) {
    this.id = id;
    this.nama = nama;
    this.username = username;
    this.password = password;
    this.peran = peran; // "pemilik" atau "penjaga"
    this.aktif = true;
  }
  // Method-method di bawah ini di-override oleh class turunannya.
  // Nama method-nya sama, perilakunya beda: itu polymorphism.
  labelPeran() { return "Pengguna"; }
  apakahPemilik() { return false; }
  bolehAkses(menu) {
    return ["dashboard", "kasir", "stok", "barang-masuk"].includes(menu);
  }
  // Factory: membuat object turunan yang sesuai dengan perannya.
  static buat(id, nama, username, password, peran) {
    return peran === "pemilik"
      ? new Pemilik(id, nama, username, password)
      : new Penjaga(id, nama, username, password);
  }
}

// ---------- Turunan 1: Pemilik warung ----------
class Pemilik extends Pengguna {
  constructor(id, nama, username, password) {
    super(id, nama, username, password, "pemilik");
  }
  labelPeran() { return "Pemilik"; }
  apakahPemilik() { return true; }
  bolehAkses(menu) { return true; } // pemilik boleh membuka semua menu
}

// ---------- Turunan 2: Penjaga warung ----------
class Penjaga extends Pengguna {
  constructor(id, nama, username, password) {
    super(id, nama, username, password, "penjaga");
  }
  labelPeran() { return "Penjaga warung"; }
  apakahPemilik() { return false; }
  bolehAkses(menu) {
    // penjaga tidak boleh membuka data master, laporan, dan kelola pengguna
    return super.bolehAkses(menu);
  }
}
