"use strict";

// ---------- Kelas ManajemenStok: pengelola seluruh sistem ----------
class ManajemenStok {
  // >>> CONSTRUCTOR: constructor()
  constructor() {
    this.daftarPengguna = [];
    this.daftarKategori = [];
    this.daftarPemasok = [];
    this.daftarBarang = [];
    this.daftarPembelian = [];
    this.daftarPenjualan = [];
    this.mutasiStok = [];
    this.penggunaAktif = null;
    this._idBerikutnya = 1;
    this._kodeBarangTerakhir = 0;
    this._nomorNotaTerakhir = 0;
  }
  // >>> METHOD: idBaru()
  idBaru() { return this._idBerikutnya++; }
  // >>> METHOD: kodeBarangBaru()
  kodeBarangBaru() {
    this._kodeBarangTerakhir += 1;
    return "BRG" + String(this._kodeBarangTerakhir).padStart(3, "0");
  }
  // >>> METHOD: nomorNotaBaru()
  nomorNotaBaru(tanggal) {
    this._nomorNotaTerakhir += 1;
    const t = tanggal || new Date();
    const ymd = t.getFullYear() + String(t.getMonth() + 1).padStart(2, "0") + String(t.getDate()).padStart(2, "0");
    return "NOTA-" + ymd + "-" + String(this._nomorNotaTerakhir).padStart(3, "0");
  }

  // ----- Login dan logout (F-01) -----
  // >>> METHOD: login()
  login(username, password, peran) {
    const pengguna = this.daftarPengguna.find(
      p => p.username.toLowerCase() === String(username).trim().toLowerCase()
    );
    if (!pengguna || pengguna.password !== password) {
      throw new Error("Username atau password salah. Coba periksa lagi.");
    }
    if (!pengguna.aktif) throw new Error("Akun ini sudah dinonaktifkan. Hubungi pemilik warung.");
    if (pengguna.peran !== peran) {
      throw new Error("Akun ini terdaftar sebagai " + pengguna.labelPeran().toLowerCase() +
        ". Pilih peran yang sesuai di atas.");
    }
    this.penggunaAktif = pengguna;
    return pengguna;
  }
  // >>> METHOD: logout()
  logout() { this.penggunaAktif = null; }
  // >>> METHOD: wajibPemilik()
  wajibPemilik() {
    if (!this.penggunaAktif || !this.penggunaAktif.apakahPemilik()) {
      throw new Error("Fitur ini hanya untuk pemilik warung.");
    }
  }

  // ----- Pencarian data -----
  // >>> METHOD: cariBarang()
  cariBarang(kode) { return this.daftarBarang.find(b => b.kode === kode); }
  // >>> METHOD: cariKategori()
  cariKategori(id) { return this.daftarKategori.find(k => k.id === id); }
  // >>> METHOD: cariPemasok()
  cariPemasok(id) { return this.daftarPemasok.find(p => p.id === id); }
  // >>> METHOD: cariPengguna()
  cariPengguna(id) { return this.daftarPengguna.find(p => p.id === id); }
  // >>> METHOD: namaKategori()
  namaKategori(barang) {
    const k = this.cariKategori(barang.kategoriId);
    return k ? k.nama : "-";
  }

  // ----- Mutasi stok: setiap perubahan stok wajib tercatat -----
  // >>> METHOD: catatMutasi()
  catatMutasi(barang, jenis, jumlah, keterangan, referensi, tanggal) {
    const mutasi = new TransaksiStok(
      this.idBaru(), tanggal || new Date(), barang, this.penggunaAktif,
      jenis, jumlah, barang.stok, keterangan, referensi
    );
    this.mutasiStok.unshift(mutasi);
    return mutasi;
  }
  // >>> METHOD: riwayatBarang()
  riwayatBarang(kode) {
    return this.mutasiStok.filter(m => m.barang.kode === kode);
  }

  // ----- Data master (F-02, pemilik) -----
  // Mendaftarkan barang baru ke daftar. Dipakai Data Master (pemilik) dan
  // Barang Masuk, supaya barang yang belum ada bisa langsung diisi sendiri
  // saat dicatat pembeliannya, oleh pemilik maupun penjaga.
  // >>> METHOD: daftarBarangBaru()
  daftarBarangBaru(nama, kategoriId, satuan, stokMinimum, hargaBeli, hargaJual) {
    nama = (nama || "").trim();
    if (!nama) throw new Error("Nama barang baru wajib diisi.");
    if (this.daftarBarang.some(b => b.aktif && b.nama.toLowerCase() === nama.toLowerCase())) {
      throw new Error("Barang \"" + nama + "\" sudah ada. Pilih barang itu dari daftar saja.");
    }
    if (!(hargaJual >= 0)) throw new Error("Harga jual barang baru wajib diisi.");
    const barang = new Barang(this.kodeBarangBaru(), nama, kategoriId, 0, satuan, hargaBeli, hargaJual, stokMinimum);
    this.daftarBarang.push(barang);
    return barang;
  }
  // >>> METHOD: tambahBarang()
  tambahBarang(nama, kategoriId, satuan, stokAwal, stokMinimum, hargaBeli, hargaJual) {
    this.wajibPemilik();
    const barang = this.daftarBarangBaru(nama, kategoriId, satuan, stokMinimum, hargaBeli, hargaJual);
    if (stokAwal > 0) {
      barang.tambahStok(stokAwal);
      this.catatMutasi(barang, "masuk", stokAwal, "Stok awal barang baru", barang.kode);
    }
    return barang;
  }
  // >>> METHOD: ubahBarang()
  ubahBarang(kode, nama, kategoriId, satuan, stokMinimum, hargaBeli, hargaJual) {
    this.wajibPemilik();
    const b = this.cariBarang(kode);
    if (!b) throw new Error("Barang tidak ditemukan.");
    b.nama = nama; b.kategoriId = kategoriId; b.satuan = satuan;
    b.stokMinimum = stokMinimum; b.hargaBeli = hargaBeli; b.hargaJual = hargaJual;
    return b;
  }
  // >>> METHOD: aturAktifBarang()
  aturAktifBarang(kode, aktif) {
    this.wajibPemilik();
    const b = this.cariBarang(kode);
    if (!b) throw new Error("Barang tidak ditemukan.");
    b.aktif = aktif;
    return b;
  }
  // >>> METHOD: tambahKategori()
  tambahKategori(nama) {
    this.wajibPemilik();
    if (this.daftarKategori.some(k => k.nama.toLowerCase() === nama.toLowerCase())) {
      throw new Error("Kategori \"" + nama + "\" sudah ada.");
    }
    const kategori = new Kategori(this.idBaru(), nama);
    this.daftarKategori.push(kategori);
    return kategori;
  }
  // >>> METHOD: ubahKategori()
  ubahKategori(id, nama) {
    this.wajibPemilik();
    if (this.daftarKategori.some(k => k.id !== id && k.nama.toLowerCase() === nama.toLowerCase())) {
      throw new Error("Kategori \"" + nama + "\" sudah ada.");
    }
    const k = this.cariKategori(id);
    if (!k) throw new Error("Kategori tidak ditemukan.");
    k.nama = nama;
    return k;
  }
  // >>> METHOD: hapusKategori()
  hapusKategori(id) {
    this.wajibPemilik();
    const dipakai = this.daftarBarang.filter(b => b.kategoriId === id).length;
    if (dipakai > 0) {
      throw new Error("Kategori ini masih dipakai " + dipakai + " barang, jadi tidak bisa dihapus.");
    }
    this.daftarKategori = this.daftarKategori.filter(k => k.id !== id);
  }
  // >>> METHOD: tambahPemasok()
  tambahPemasok(nama, telepon, alamat) {
    this.wajibPemilik();
    const pemasok = new Pemasok(this.idBaru(), nama, telepon, alamat);
    this.daftarPemasok.push(pemasok);
    return pemasok;
  }
  // >>> METHOD: ubahPemasok()
  ubahPemasok(id, nama, telepon, alamat) {
    this.wajibPemilik();
    const p = this.cariPemasok(id);
    if (!p) throw new Error("Pemasok tidak ditemukan.");
    p.nama = nama; p.telepon = telepon; p.alamat = alamat;
    return p;
  }
  // >>> METHOD: hapusPemasok()
  hapusPemasok(id) {
    this.wajibPemilik();
    const dipakai = this.daftarPembelian.filter(pb => pb.pemasok && pb.pemasok.id === id).length;
    if (dipakai > 0) {
      throw new Error("Pemasok ini sudah punya " + dipakai + " catatan pembelian, jadi tidak bisa dihapus.");
    }
    this.daftarPemasok = this.daftarPemasok.filter(p => p.id !== id);
  }

  // ----- Barang masuk (F-03) -----
  // >>> METHOD: catatPembelian()
  catatPembelian(pemasok, barang, jumlah, hargaBeli, tglKedaluwarsa, tanggal) {
    if (!barang || !barang.aktif) throw new Error("Pilih barang yang masih aktif.");
    if (!(jumlah > 0)) throw new Error("Jumlah masuk harus lebih dari 0.");
    if (hargaBeli < 0) throw new Error("Harga beli tidak boleh negatif.");
    const detail = new DetailPembelian(barang, jumlah, hargaBeli, tglKedaluwarsa);
    const pembelian = new Pembelian(this.idBaru(), pemasok || null, this.penggunaAktif, tanggal || new Date(), [detail]);
    barang.tambahStok(jumlah);
    barang.hargaBeli = hargaBeli; // harga beli mengikuti pembelian terakhir
    this.daftarPembelian.unshift(pembelian);
    this.catatMutasi(barang, "masuk", jumlah,
      "Dibeli dari " + (pemasok ? pemasok.nama : "pemasok lain"),
      "Pembelian #" + pembelian.id, pembelian.tanggal);
    return pembelian;
  }

  // ----- Penjualan kasir (F-04) -----
  // keranjang: [{barang, jumlah}]
  // >>> METHOD: catatPenjualan()
  catatPenjualan(keranjang, bayar, tanggal) {
    if (!keranjang.length) throw new Error("Keranjang masih kosong. Pilih barang dulu.");
    for (const item of keranjang) {
      if (!item.barang.aktif) throw new Error(item.barang.nama + " sudah dinonaktifkan.");
      if (!(item.jumlah > 0)) throw new Error("Jumlah " + item.barang.nama + " harus lebih dari 0.");
      if (item.jumlah > item.barang.stok) {
        throw new Error("Stok " + item.barang.nama + " tinggal " + item.barang.stok +
          " " + item.barang.satuan + ", tidak cukup untuk dijual " + item.jumlah + ".");
      }
    }
    const detail = keranjang.map(item =>
      new DetailPenjualan(item.barang, item.jumlah, item.barang.hargaJual, item.barang.hargaBeli));
    const penjualan = new Penjualan(this.idBaru(), this.nomorNotaBaru(tanggal),
      this.penggunaAktif, tanggal || new Date(), detail, bayar);
    if (bayar < penjualan.total()) {
      throw new Error("Uang bayar kurang " + formatRupiah(penjualan.total() - bayar) + " dari total belanja.");
    }
    for (const d of detail) {
      d.barang.kurangiStok(d.jumlah);
      this.catatMutasi(d.barang, "keluar", -d.jumlah, "Terjual, " + penjualan.noNota,
        penjualan.noNota, penjualan.tanggal);
    }
    this.daftarPenjualan.unshift(penjualan);
    return penjualan;
  }

  // ----- Penyesuaian stok (F-05, pemilik, alasan wajib) -----
  // >>> METHOD: sesuaikanStok()
  sesuaikanStok(barang, stokFisik, alasan) {
    this.wajibPemilik();
    if (!String(alasan || "").trim()) throw new Error("Alasan penyesuaian wajib diisi.");
    if (stokFisik < 0) throw new Error("Stok tidak boleh negatif.");
    const selisih = stokFisik - barang.stok;
    if (selisih === 0) throw new Error("Stok fisik sama dengan catatan, tidak ada yang perlu disesuaikan.");
    barang.stok = stokFisik;
    this.catatMutasi(barang, "penyesuaian", selisih, String(alasan).trim(), "Penyesuaian");
    return selisih;
  }

  // ----- Batalkan transaksi (F-11, pemilik) -----
  // Transaksi tidak dihapus: statusnya jadi "batal" dan dibuat mutasi balik.
  // >>> METHOD: batalkanPenjualan()
  batalkanPenjualan(id) {
    this.wajibPemilik();
    const penjualan = this.daftarPenjualan.find(p => p.id === id);
    if (!penjualan) throw new Error("Penjualan tidak ditemukan.");
    if (penjualan.status === "batal") throw new Error("Penjualan ini sudah dibatalkan sebelumnya.");
    penjualan.status = "batal";
    for (const d of penjualan.detail) {
      d.barang.tambahStok(d.jumlah);
      this.catatMutasi(d.barang, "batal", d.jumlah,
        "Pembatalan penjualan " + penjualan.noNota, penjualan.noNota);
    }
    return penjualan;
  }
  // >>> METHOD: batalkanPembelian()
  batalkanPembelian(id) {
    this.wajibPemilik();
    const pembelian = this.daftarPembelian.find(p => p.id === id);
    if (!pembelian) throw new Error("Pembelian tidak ditemukan.");
    if (pembelian.status === "batal") throw new Error("Pembelian ini sudah dibatalkan sebelumnya.");
    for (const d of pembelian.detail) {
      if (d.jumlah > d.barang.stok) {
        throw new Error("Tidak bisa dibatalkan: stok " + d.barang.nama + " tinggal " + d.barang.stok +
          " " + d.barang.satuan + ", sebagian sudah terjual. Membatalkannya membuat stok negatif.");
      }
    }
    pembelian.status = "batal";
    for (const d of pembelian.detail) {
      d.barang.kurangiStok(d.jumlah);
      this.catatMutasi(d.barang, "batal", -d.jumlah,
        "Pembatalan pembelian #" + pembelian.id, "Pembelian #" + pembelian.id);
    }
    return pembelian;
  }

  // ----- Peringatan (F-07) -----
  // >>> METHOD: barangPerluDibeli()
  barangPerluDibeli() {
    return this.daftarBarang
      .filter(b => b.aktif && b.stok <= b.stokMinimum)
      .sort((a, b) => a.stok - b.stok);
  }
  // Rincian pembelian yang kedaluwarsanya 30 hari lagi atau sudah lewat,
  // dan belum ditandai sudah dicek.
  // >>> METHOD: peringatanKedaluwarsa()
  peringatanKedaluwarsa() {
    const batas = new Date();
    batas.setHours(23, 59, 59, 999);
    batas.setDate(batas.getDate() + 30);
    const hasil = [];
    for (const pembelian of this.daftarPembelian) {
      if (pembelian.status !== "selesai") continue;
      for (const d of pembelian.detail) {
        if (d.tglKedaluwarsa && !d.sudahDicek && d.tglKedaluwarsa <= batas) {
          hasil.push({ pembelian: pembelian, detail: d });
        }
      }
    }
    return hasil.sort((a, b) => a.detail.tglKedaluwarsa - b.detail.tglKedaluwarsa);
  }

  // ----- Akun pengguna (F-10, pemilik) -----
  // >>> METHOD: tambahPengguna()
  tambahPengguna(nama, username, password, peran) {
    this.wajibPemilik();
    if (this.daftarPengguna.some(p => p.username.toLowerCase() === username.toLowerCase())) {
      throw new Error("Username \"" + username + "\" sudah dipakai akun lain.");
    }
    if (String(password).length < 6) throw new Error("Password minimal 6 karakter.");
    const pengguna = Pengguna.buat(this.idBaru(), nama, username, password, peran);
    this.daftarPengguna.push(pengguna);
    return pengguna;
  }
  // >>> METHOD: ubahPengguna()
  ubahPengguna(id, nama, username, passwordBaru, peran) {
    this.wajibPemilik();
    const p = this.cariPengguna(id);
    if (!p) throw new Error("Akun tidak ditemukan.");
    if (this.daftarPengguna.some(x => x.id !== id && x.username.toLowerCase() === username.toLowerCase())) {
      throw new Error("Username \"" + username + "\" sudah dipakai akun lain.");
    }
    if (p.id === this.penggunaAktif.id && peran !== "pemilik") {
      throw new Error("Kamu sedang masuk sebagai pemilik, peran akun sendiri tidak bisa diturunkan.");
    }
    if (passwordBaru && String(passwordBaru).length < 6) {
      throw new Error("Password minimal 6 karakter.");
    }
    if (p.peran !== peran) {
      // Peran berubah = class-nya ikut berubah (Pemilik <-> Penjaga),
      // jadi object-nya dibuat ulang sebagai turunan yang sesuai.
      const pengganti = Pengguna.buat(p.id, nama, username,
        passwordBaru || p.password, peran);
      pengganti.aktif = p.aktif;
      this.daftarPengguna[this.daftarPengguna.indexOf(p)] = pengganti;
      if (this.penggunaAktif && this.penggunaAktif.id === p.id) {
        this.penggunaAktif = pengganti;
      }
      return pengganti;
    }
    p.nama = nama; p.username = username;
    if (passwordBaru) p.password = passwordBaru;
    return p;
  }
  // >>> METHOD: aturAktifPengguna()
  aturAktifPengguna(id, aktif) {
    this.wajibPemilik();
    const p = this.cariPengguna(id);
    if (!p) throw new Error("Akun tidak ditemukan.");
    if (!aktif && p.id === this.penggunaAktif.id) {
      throw new Error("Akun yang sedang dipakai tidak bisa dinonaktifkan.");
    }
    if (!aktif && p.apakahPemilik() &&
        this.daftarPengguna.filter(x => x.apakahPemilik() && x.aktif).length <= 1) {
      throw new Error("Harus ada minimal satu akun pemilik yang aktif.");
    }
    p.aktif = aktif;
    return p;
  }

  // ----- Ringkasan dan laporan (F-09) -----
  // >>> METHOD: penjualanSelesai()
  penjualanSelesai() { return this.daftarPenjualan.filter(p => p.status === "selesai"); }
  // >>> METHOD: pembelianSelesai()
  pembelianSelesai() { return this.daftarPembelian.filter(p => p.status === "selesai"); }
  // >>> METHOD: penjualanHariIni()
  penjualanHariIni() {
    const awal = new Date(); awal.setHours(0, 0, 0, 0);
    return this.penjualanSelesai().filter(p => p.tanggal >= awal);
  }
  // >>> METHOD: totalPenjualanHariIni()
  totalPenjualanHariIni() {
    return this.penjualanHariIni().reduce((t, p) => t + p.total(), 0);
  }
  // >>> METHOD: labaHariIni()
  labaHariIni() {
    return this.penjualanHariIni().reduce((t, p) => t + p.labaKotor(), 0);
  }
  // >>> METHOD: labaKotorTotal()
  labaKotorTotal() {
    return this.penjualanSelesai().reduce((t, p) => t + p.labaKotor(), 0);
  }
  // >>> METHOD: totalNilaiPersediaan()
  totalNilaiPersediaan() {
    return this.daftarBarang.filter(b => b.aktif).reduce((t, b) => t + b.nilaiPersediaan(), 0);
  }
  // >>> METHOD: ringkasanKategori()
  ringkasanKategori() {
    const hasil = {};
    for (const b of this.daftarBarang.filter(x => x.aktif)) {
      const nama = this.namaKategori(b);
      if (!hasil[nama]) hasil[nama] = { kategori: nama, jenis: 0, unit: 0, nilai: 0 };
      hasil[nama].jenis += 1;
      hasil[nama].unit += b.stok;
      hasil[nama].nilai += b.nilaiPersediaan();
    }
    return Object.values(hasil).sort((a, b) => b.nilai - a.nilai);
  }
  // Laba kotor per barang dari penjualan selesai: Σ (harga jual - harga beli) x jumlah
  // >>> METHOD: labaPerBarang()
  labaPerBarang() {
    const hasil = {};
    for (const penjualan of this.penjualanSelesai()) {
      for (const d of penjualan.detail) {
        const kunci = d.barang.kode;
        if (!hasil[kunci]) {
          hasil[kunci] = { barang: d.barang, terjual: 0, omzet: 0, modal: 0, laba: 0 };
        }
        hasil[kunci].terjual += d.jumlah;
        hasil[kunci].omzet += d.subtotal();
        hasil[kunci].modal += d.hargaBeli * d.jumlah;
        hasil[kunci].laba += d.labaKotor();
      }
    }
    return Object.values(hasil).sort((a, b) => b.laba - a.laba);
  }
}
