"use strict";

// ---------- Kelas induk Pengguna (inheritance) ----------
// Atribut dan perilaku umum semua akun ada di sini.
// Pemilik dan Penjaga mewarisi class ini dengan kata kunci extends.
class Pengguna {
  // >>> CONSTRUCTOR: constructor()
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
  // >>> METHOD: labelPeran()
  // >>> POLYMORPHISM: labelPeran() versi class induk, di-override turunannya
  labelPeran() { return "Pengguna"; }
  // >>> METHOD: apakahPemilik()
  // >>> POLYMORPHISM: apakahPemilik() versi class induk, di-override turunannya
  apakahPemilik() { return false; }
  // >>> METHOD: bolehAkses()
  // >>> POLYMORPHISM: bolehAkses() versi class induk, di-override turunannya
  bolehAkses(menu) {
    return ["dashboard", "kasir", "stok", "barang-masuk"].includes(menu);
  }
  // Factory: membuat object turunan yang sesuai dengan perannya.
  // >>> METHOD: buat()
  static buat(id, nama, username, password, peran) {
    return peran === "pemilik"
      ? new Pemilik(id, nama, username, password)
      : new Penjaga(id, nama, username, password);
  }
}

// ---------- Turunan 1: Pemilik warung ----------
// >>> INHERITANCE: Pemilik mewarisi Pengguna (extends)
class Pemilik extends Pengguna {
  // >>> CONSTRUCTOR: constructor()
  constructor(id, nama, username, password) {
    super(id, nama, username, password, "pemilik");
  }
  // >>> METHOD: labelPeran()
  // >>> POLYMORPHISM: labelPeran() di-override Pemilik, perilaku beda dari induknya
  labelPeran() { return "Pemilik"; }
  // >>> METHOD: apakahPemilik()
  // >>> POLYMORPHISM: apakahPemilik() di-override Pemilik, perilaku beda dari induknya
  apakahPemilik() { return true; }
  // >>> METHOD: bolehAkses()
  // >>> POLYMORPHISM: bolehAkses() di-override Pemilik, perilaku beda dari induknya
  bolehAkses(menu) { return true; } // pemilik boleh membuka semua menu
}

// ---------- Turunan 2: Penjaga warung ----------
// >>> INHERITANCE: Penjaga mewarisi Pengguna (extends)
class Penjaga extends Pengguna {
  // >>> CONSTRUCTOR: constructor()
  constructor(id, nama, username, password) {
    super(id, nama, username, password, "penjaga");
  }
  // >>> METHOD: labelPeran()
  // >>> POLYMORPHISM: labelPeran() di-override Penjaga, perilaku beda dari induknya
  labelPeran() { return "Penjaga warung"; }
  // >>> METHOD: apakahPemilik()
  // >>> POLYMORPHISM: apakahPemilik() di-override Penjaga, perilaku beda dari induknya
  apakahPemilik() { return false; }
  // >>> METHOD: bolehAkses()
  // >>> POLYMORPHISM: bolehAkses() di-override Penjaga, perilaku beda dari induknya
  bolehAkses(menu) {
    // penjaga tidak boleh membuka data master, laporan, dan kelola pengguna
    return super.bolehAkses(menu);
  }
}
