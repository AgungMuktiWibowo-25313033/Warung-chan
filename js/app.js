"use strict";

// ---------- Keadaan tampilan ----------
const $ = id => document.getElementById(id);
let peranDipilih = "pemilik";
let halamanAktif = "dashboard";
let keranjang = []; // [{kode, jumlah}]
let kodeKeranjangTerakhir = null;
let kataCariKasir = "";
let kataCariStok = "";
let kategoriStokAktif = "Semua";
let urutanStok = "nama";
let tabMasterAktif = "barang";
let laporanAktif = "stok";
let kodeBarangDiedit = null;
let idKategoriDiedit = null;
let idPemasokDiedit = null;
let idPenggunaDiedit = null;
let kodePenyesuaian = null;
let aksiKonfirmasi = null;

function apakahPemilik() {
  return sistem.penggunaAktif && sistem.penggunaAktif.apakahPemilik();
}

// ---------- Toast dan modal ----------
let timerToast = null;
function tampilkanToast(pesan, gagal) {
  const toast = $("toast");
  toast.textContent = pesan;
  toast.className = "toast tampil" + (gagal ? " gagal" : "");
  clearTimeout(timerToast);
  timerToast = setTimeout(() => { toast.className = "toast"; }, 3400);
}
function bukaModal(id) {
  $(id).classList.add("terbuka");
  const isian = $(id).querySelector("input, select, textarea");
  if (isian) setTimeout(() => isian.focus(), 60);
}
function tutupModal(elemen) {
  elemen.classList.remove("terbuka");
}
document.querySelectorAll(".latar-modal").forEach(latar => {
  latar.addEventListener("click", e => { if (e.target === latar) tutupModal(latar); });
  latar.querySelectorAll("[data-tutup]").forEach(tombol => {
    tombol.addEventListener("click", () => tutupModal(latar));
  });
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    document.querySelectorAll(".latar-modal.terbuka").forEach(tutupModal);
  }
});
function tampilkanError(id, pesan) {
  const el = $(id);
  el.textContent = pesan || "";
  el.classList.toggle("tampil", !!pesan);
  if (pesan) {
    el.classList.remove("tampil");
    void el.offsetWidth; // ulang animasi goyang
    el.classList.add("tampil");
  }
}

// Angka ringkasan menghitung naik supaya perubahannya kelihatan.
// Kalau animasi dimatikan di perangkat, angka langsung tampil.
function animasiAngka(elemen, tujuan, pemformat) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    elemen.textContent = pemformat(tujuan);
    return;
  }
  const durasi = 650, mulai = performance.now();
  function langkah(sekarang) {
    const p = Math.min((sekarang - mulai) / durasi, 1);
    const halus = 1 - Math.pow(1 - p, 3);
    elemen.textContent = pemformat(tujuan * halus);
    if (p < 1) requestAnimationFrame(langkah);
  }
  requestAnimationFrame(langkah);
}

// ---------- Login dan logout (F-01) ----------
function pilihPeran(peran) {
  peranDipilih = peran;
  $("peranPemilik").classList.toggle("terpilih", peran === "pemilik");
  $("peranPenjaga").classList.toggle("terpilih", peran === "penjaga");
  $("peranPemilik").setAttribute("aria-pressed", peran === "pemilik");
  $("peranPenjaga").setAttribute("aria-pressed", peran === "penjaga");
  tampilkanError("errorLogin", "");
}
$("peranPemilik").addEventListener("click", () => pilihPeran("pemilik"));
$("peranPenjaga").addEventListener("click", () => pilihPeran("penjaga"));

$("formLogin").addEventListener("submit", e => {
  e.preventDefault();
  try {
    const pengguna = sistem.login($("loginUsername").value, $("loginPassword").value, peranDipilih);
    tampilkanError("errorLogin", "");
    $("layarLogin").hidden = true;
    $("aplikasi").hidden = false;
    $("namaPenggunaAktif").textContent = pengguna.nama;
    $("peranPenggunaAktif").textContent = pengguna.labelPeran();
    $("sapaanPengguna").textContent = "Masuk sebagai " + pengguna.nama + " (" + pengguna.labelPeran() + ")";
    // Menu khusus pemilik disembunyikan untuk penjaga warung
    document.querySelectorAll("[data-khusus-pemilik]").forEach(el => {
      el.hidden = !pengguna.apakahPemilik();
    });
    keranjang = [];
    $("uangBayar").value = "";
    $("strukTerakhir").innerHTML = "";
    pindahHalaman("dashboard");
    tampilkanToast("Selamat datang, " + pengguna.nama + ".");
  } catch (err) {
    tampilkanError("errorLogin", err.message);
  }
});

$("tombolKeluar").addEventListener("click", () => {
  const nama = sistem.penggunaAktif ? sistem.penggunaAktif.nama : "";
  sistem.logout();
  $("aplikasi").hidden = true;
  $("layarLogin").hidden = false;
  $("loginPassword").value = "";
  tampilkanToast("Sampai jumpa, " + nama + ". Kamu sudah keluar.");
});

// ---------- Pindah halaman ----------
function pindahHalaman(nama) {
  // Penjaga warung tidak bisa membuka halaman khusus pemilik
  if (!apakahPemilik() && ["data-master", "laporan", "pengguna"].includes(nama)) {
    tampilkanToast("Halaman itu hanya untuk pemilik warung.", true);
    nama = "dashboard";
  }
  halamanAktif = nama;
  document.querySelectorAll(".halaman").forEach(h => h.classList.remove("aktif"));
  $("halaman-" + nama).classList.add("aktif");
  document.querySelectorAll("#menuUtama button").forEach(b => {
    const aktif = b.getAttribute("data-halaman") === nama;
    b.classList.toggle("aktif", aktif);
    if (aktif) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
  segarkanSemua();
}
document.querySelectorAll("#menuUtama button").forEach(b => {
  b.addEventListener("click", () => pindahHalaman(b.getAttribute("data-halaman")));
});
document.querySelectorAll("[data-ke-halaman]").forEach(b => {
  b.addEventListener("click", () => pindahHalaman(b.getAttribute("data-ke-halaman")));
});

// ---------- Dashboard ----------
function htmlMutasi(daftar, tampilkanBarang) {
  if (!daftar.length) return '<li class="kosong-aman">Belum ada pergerakan stok yang tercatat.</li>';
  const panah = { masuk: "↓", keluar: "↑", penyesuaian: "=", batal: "↩" };
  return daftar.map(m =>
    "<li>" +
      '<div class="arah ' + m.jenis + '" aria-hidden="true">' + panah[m.jenis] + "</div>" +
      '<div class="info"><b>' + amankanTeks(tampilkanBarang ? m.barang.nama : m.labelJenis()) + "</b>" +
      '<span class="keterangan">' + amankanTeks(m.keterangan) +
      (m.pengguna ? " · oleh " + amankanTeks(m.pengguna.nama) : "") +
      " · stok akhir " + m.stokAkhir + " " + m.barang.satuan + "</span></div>" +
      '<span class="waktu">' + formatWaktu(m.tanggal) + "</span>" +
      '<span class="jumlah ' + (m.jumlah >= 0 ? "positif" : "negatif") + '">' + m.tandaJumlah() + "</span>" +
    "</li>"
  ).join("");
}

function tampilkanDashboard() {
  const perluDibeli = sistem.barangPerluDibeli();
  const kedaluwarsa = sistem.peringatanKedaluwarsa();
  const habis = perluDibeli.filter(b => b.stok === 0).length;
  const penjualanHariIni = sistem.penjualanHariIni();

  // Angka laba hanya tampil untuk pemilik (aturan dokumen desain)
  const kartu = [
    { nilai: sistem.totalPenjualanHariIni(), format: formatRupiah, label: "Penjualan hari ini",
      catatan: penjualanHariIni.length + " transaksi selesai", kelas: "" }
  ];
  if (apakahPemilik()) {
    kartu.push({ nilai: sistem.labaHariIni(), format: formatRupiah, label: "Laba kotor hari ini",
      catatan: "dari penjualan hari ini", kelas: "" });
  }
  kartu.push(
    { nilai: perluDibeli.length, format: formatAngka, label: "Stok menipis",
      catatan: habis > 0 ? habis + " barang sudah habis" : "semua masih tersedia",
      kelas: perluDibeli.length ? "kuning" : "" },
    { nilai: kedaluwarsa.length, format: formatAngka, label: "Hampir kedaluwarsa",
      catatan: kedaluwarsa.length ? "dalam 30 hari ke depan" : "tidak ada peringatan",
      kelas: kedaluwarsa.length ? "merah" : "" }
  );
  const wadah = $("statistikDashboard");
  wadah.className = "statistik" + (kartu.length === 3 ? " tiga" : "");
  wadah.innerHTML = kartu.map(k =>
    '<div class="kartu-stat ' + k.kelas + '">' +
      '<div class="angka" data-nilai="' + k.nilai + '">0</div>' +
      '<div class="label">' + k.label + "</div>" +
      '<div class="catatan">' + k.catatan + "</div>" +
    "</div>"
  ).join("");
  wadah.querySelectorAll(".angka").forEach((el, i) => {
    animasiAngka(el, kartu[i].nilai, kartu[i].format);
  });

  // Lencana menu stok
  const lencana = $("lencanaMenipis");
  lencana.textContent = perluDibeli.length;
  lencana.style.display = perluDibeli.length ? "grid" : "none";

  // Daftar perlu dibeli (F-07)
  $("daftarPerluDibeli").innerHTML = perluDibeli.length ? perluDibeli.map(b =>
    '<li class="' + b.statusStok() + '">' +
      '<div class="info"><b>' + amankanTeks(b.nama) + "</b>" +
      '<span class="kecil">' + (b.stok === 0 ? "Stok habis" : "Stok menipis") +
      ", minimum " + b.stokMinimum + " " + b.satuan + "</span></div>" +
      '<div class="sisa-stok">' + b.stok + "<small>" + b.satuan + "</small></div>" +
      '<button type="button" class="tombol-aksi" data-beli-lagi="' + b.kode + '">Beli lagi</button>' +
    "</li>"
  ).join("") : '<li class="kosong-aman">Semua stok aman, tidak ada yang perlu dibeli lagi.</li>';

  // Peringatan kedaluwarsa (F-07), bisa ditandai sudah dicek
  $("daftarKedaluwarsa").innerHTML = kedaluwarsa.length ? kedaluwarsa.map((p, i) => {
    const sisa = sisaHari(p.detail.tglKedaluwarsa);
    return '<li class="' + (sisa < 0 ? "habis" : "menipis") + '">' +
      '<div class="info"><b>' + amankanTeks(p.detail.barang.nama) + "</b>" +
      '<span class="kecil">' + teksKedaluwarsa(p.detail.tglKedaluwarsa) +
      " · sisa stok " + p.detail.barang.stok + " " + p.detail.barang.satuan + "</span></div>" +
      '<button type="button" class="tombol-aksi" data-sudah-dicek="' + p.pembelian.id + '">Sudah dicek</button>' +
    "</li>";
  }).join("") : '<li class="kosong-aman">Tidak ada barang yang hampir kedaluwarsa.</li>';

  $("mutasiTerakhir").innerHTML = htmlMutasi(sistem.mutasiStok.slice(0, 6), true);
}

$("daftarPerluDibeli").addEventListener("click", e => {
  const tombol = e.target.closest("[data-beli-lagi]");
  if (!tombol) return;
  pindahHalaman("barang-masuk");
  $("bmBarang").value = tombol.getAttribute("data-beli-lagi");
  perbaruiInfoBarangMasuk();
  $("bmJumlah").focus();
});
$("daftarKedaluwarsa").addEventListener("click", e => {
  const tombol = e.target.closest("[data-sudah-dicek]");
  if (!tombol) return;
  const pembelian = sistem.daftarPembelian.find(p => p.id === Number(tombol.getAttribute("data-sudah-dicek")));
  if (!pembelian) return;
  pembelian.detail.forEach(d => { d.sudahDicek = true; });
  tampilkanToast("Peringatan " + pembelian.detail[0].barang.nama + " ditandai sudah dicek.");
  segarkanSemua();
});

// ---------- Penjualan kasir (F-04) ----------
function jumlahDiKeranjang(kode) {
  const item = keranjang.find(k => k.kode === kode);
  return item ? item.jumlah : 0;
}
function totalKeranjang() {
  return keranjang.reduce((t, k) => t + sistem.cariBarang(k.kode).hargaJual * k.jumlah, 0);
}

function tampilkanKasir() {
  const kata = kataCariKasir.trim().toLowerCase();
  const daftar = sistem.daftarBarang
    .filter(b => b.aktif)
    .filter(b => !kata || b.nama.toLowerCase().includes(kata) || b.kode.toLowerCase().includes(kata))
    .sort((a, b) => a.nama.localeCompare(b.nama));

  $("daftarPilihBarang").innerHTML = daftar.length ? daftar.map(b => {
    const diKeranjang = jumlahDiKeranjang(b.kode);
    const sisaBisaDijual = b.stok - diKeranjang;
    return "<li>" +
      '<button type="button" data-pilih-barang="' + b.kode + '"' + (sisaBisaDijual <= 0 ? " disabled" : "") +
        ' aria-label="Tambah ' + amankanTeks(b.nama) + ' ke keranjang">' +
        '<span class="info"><b>' + amankanTeks(b.nama) + "</b>" +
        '<span class="kecil">' + b.kode + " · stok " + b.stok + " " + b.satuan +
        (b.stok === 0 ? " · habis" : b.statusStok() === "menipis" ? " · menipis" : "") +
        (diKeranjang ? " · di keranjang " + diKeranjang : "") + "</span></span>" +
        '<span class="harga-pilih">' + formatRupiah(b.hargaJual) + "</span>" +
        '<span class="tambah-ikon" aria-hidden="true">+</span>' +
      "</button></li>";
  }).join("") : '<li class="kosong-aman">Tidak ada barang yang cocok dengan pencarian ini.</li>';

  $("catatanKeranjang").textContent = keranjang.length
    ? keranjang.reduce((t, k) => t + k.jumlah, 0) + " item dari " + keranjang.length + " jenis barang"
    : "Belum ada barang";

  $("isiKeranjang").innerHTML = keranjang.length ? keranjang.map(k => {
    const b = sistem.cariBarang(k.kode);
    return '<li class="' + (k.kode === kodeKeranjangTerakhir ? "baru" : "") + '">' +
      '<div class="info"><b>' + amankanTeks(b.nama) + "</b>" +
      '<span class="kecil">' + formatRupiah(b.hargaJual) + " per " + b.satuan +
      " · stok " + b.stok + "</span></div>" +
      '<div class="atur-qty">' +
        '<button type="button" data-qty-kurang="' + k.kode + '" aria-label="Kurangi jumlah ' + amankanTeks(b.nama) + '">−</button>' +
        '<span class="qty">' + k.jumlah + "</span>" +
        '<button type="button" data-qty-tambah="' + k.kode + '" aria-label="Tambah jumlah ' + amankanTeks(b.nama) + '">+</button>' +
      "</div>" +
      '<span class="subtotal">' + formatRupiah(b.hargaJual * k.jumlah) + "</span>" +
      '<button type="button" class="tombol-buang" data-buang="' + k.kode + '" aria-label="Buang ' + amankanTeks(b.nama) + ' dari keranjang">✕</button>' +
    "</li>";
  }).join("") : '<li class="kosong-aman">Ketuk barang di daftar pilihan untuk mulai menjual.</li>';
  kodeKeranjangTerakhir = null;

  perbaruiBayar();

  // Riwayat penjualan, pemilik bisa membatalkan (F-11)
  const hariIni = sistem.penjualanHariIni();
  $("ringkasPenjualanHariIni").textContent =
    "Hari ini " + hariIni.length + " transaksi, " + formatRupiah(sistem.totalPenjualanHariIni());
  $("riwayatPenjualan").innerHTML = sistem.daftarPenjualan.length
    ? sistem.daftarPenjualan.slice(0, 15).map(p =>
      '<li class="' + (p.status === "batal" ? "dibatalkan" : "") + '">' +
        '<div class="arah ' + (p.status === "batal" ? "batal" : "keluar") + '" aria-hidden="true">' +
          (p.status === "batal" ? "↩" : "↑") + "</div>" +
        '<div class="info"><b>' + p.noNota + "</b> " +
          '<span class="status ' + p.status + '">' + (p.status === "batal" ? "Dibatalkan" : "Selesai") + "</span>" +
          '<span class="keterangan">' +
            p.detail.map(d => amankanTeks(d.barang.nama) + " x" + d.jumlah).join(", ") +
            " · oleh " + amankanTeks(p.pengguna.nama) +
            (apakahPemilik() && p.status === "selesai" ? " · laba " + formatRupiah(p.labaKotor()) : "") +
          "</span></div>" +
        '<span class="waktu">' + formatWaktu(p.tanggal) + "</span>" +
        '<span class="jumlah negatif">' + formatRupiah(p.total()) + "</span>" +
        (apakahPemilik() && p.status === "selesai"
          ? '<button type="button" class="tombol-aksi bahaya" data-batal-jual="' + p.id + '">Batalkan</button>'
          : "") +
      "</li>"
    ).join("")
    : '<li class="kosong-aman">Belum ada penjualan yang tercatat.</li>';
}

function perbaruiBayar() {
  const total = totalKeranjang();
  const bayar = Number($("uangBayar").value) || 0;
  const kembali = bayar - total;
  $("totalKeranjang").textContent = formatRupiah(total);
  const elKembali = $("nilaiKembali");
  if (!keranjang.length) {
    elKembali.textContent = "Rp0";
    elKembali.className = "nilai-kembali";
  } else if (kembali < 0) {
    elKembali.textContent = "Kurang " + formatRupiah(-kembali);
    elKembali.className = "nilai-kembali kurang";
  } else {
    elKembali.textContent = formatRupiah(kembali);
    elKembali.className = "nilai-kembali cukup";
  }
  $("tombolSimpanPenjualan").disabled = !keranjang.length;
}

$("cariKasir").addEventListener("input", e => {
  kataCariKasir = e.target.value;
  tampilkanKasir();
});
$("daftarPilihBarang").addEventListener("click", e => {
  const tombol = e.target.closest("[data-pilih-barang]");
  if (!tombol || tombol.disabled) return;
  const kode = tombol.getAttribute("data-pilih-barang");
  const barang = sistem.cariBarang(kode);
  const item = keranjang.find(k => k.kode === kode);
  if (item) {
    if (item.jumlah >= barang.stok) {
      tampilkanToast("Stok " + barang.nama + " tinggal " + barang.stok + " " + barang.satuan + ".", true);
      return;
    }
    item.jumlah += 1;
  } else {
    keranjang.push({ kode: kode, jumlah: 1 });
  }
  kodeKeranjangTerakhir = kode;
  $("strukTerakhir").innerHTML = "";
  tampilkanError("errorPenjualan", "");
  tampilkanKasir();
});
$("isiKeranjang").addEventListener("click", e => {
  const tambah = e.target.closest("[data-qty-tambah]");
  const kurang = e.target.closest("[data-qty-kurang]");
  const buang = e.target.closest("[data-buang]");
  if (tambah) {
    const kode = tambah.getAttribute("data-qty-tambah");
    const barang = sistem.cariBarang(kode);
    const item = keranjang.find(k => k.kode === kode);
    if (item.jumlah >= barang.stok) {
      tampilkanToast("Stok " + barang.nama + " tinggal " + barang.stok + " " + barang.satuan +
        ", tidak bisa dijual lebih dari itu.", true);
      return;
    }
    item.jumlah += 1;
    kodeKeranjangTerakhir = kode;
  } else if (kurang) {
    const kode = kurang.getAttribute("data-qty-kurang");
    const item = keranjang.find(k => k.kode === kode);
    item.jumlah -= 1;
    if (item.jumlah <= 0) keranjang = keranjang.filter(k => k.kode !== kode);
  } else if (buang) {
    keranjang = keranjang.filter(k => k.kode !== buang.getAttribute("data-buang"));
  } else {
    return;
  }
  tampilkanKasir();
});
$("uangBayar").addEventListener("input", perbaruiBayar);
document.querySelectorAll("[data-uang]").forEach(tombol => {
  tombol.addEventListener("click", () => {
    const nilai = tombol.getAttribute("data-uang");
    $("uangBayar").value = nilai === "pas" ? totalKeranjang() : Number(nilai);
    perbaruiBayar();
  });
});
$("tombolSimpanPenjualan").addEventListener("click", () => {
  try {
    const isi = keranjang.map(k => ({ barang: sistem.cariBarang(k.kode), jumlah: k.jumlah }));
    const penjualan = sistem.catatPenjualan(isi, Number($("uangBayar").value) || 0);
    keranjang = [];
    $("uangBayar").value = "";
    tampilkanError("errorPenjualan", "");
    $("strukTerakhir").innerHTML =
      '<div class="struk-sukses"><b>Penjualan tersimpan</b>' +
      "<p>" + penjualan.noNota + " · total " + formatRupiah(penjualan.total()) +
      " · bayar " + formatRupiah(penjualan.bayar) + "</p>" +
      '<p class="kembalian-besar">Kembali ' + formatRupiah(penjualan.kembalian()) + "</p></div>";
    tampilkanToast("Penjualan " + penjualan.noNota + " tersimpan, stok sudah berkurang.");
    segarkanSemua();
  } catch (err) {
    tampilkanError("errorPenjualan", err.message);
  }
});
$("riwayatPenjualan").addEventListener("click", e => {
  const tombol = e.target.closest("[data-batal-jual]");
  if (!tombol) return;
  const penjualan = sistem.daftarPenjualan.find(p => p.id === Number(tombol.getAttribute("data-batal-jual")));
  mintaKonfirmasi(
    "Batalkan penjualan ini?",
    penjualan.noNota + " sebesar " + formatRupiah(penjualan.total()) +
      " akan dibatalkan. Stok barangnya kembali seperti semula dan pembatalannya tercatat di riwayat. Transaksinya tidak dihapus.",
    "Ya, Batalkan",
    () => {
      sistem.batalkanPenjualan(penjualan.id);
      tampilkanToast("Penjualan " + penjualan.noNota + " dibatalkan, stok sudah kembali.");
    }
  );
});

// ---------- Barang masuk (F-03) ----------
function isiPilihanBarangMasuk() {
  const pemasokTerpilih = $("bmPemasok").value;
  const barangTerpilih = $("bmBarang").value;
  $("bmPemasok").innerHTML =
    '<option value="">Tanpa pemasok / kulakan sendiri</option>' +
    sistem.daftarPemasok.map(p =>
      '<option value="' + p.id + '">' + amankanTeks(p.nama) + "</option>").join("");
  if (pemasokTerpilih) $("bmPemasok").value = pemasokTerpilih;
  $("bmBarang").innerHTML =
    '<option value="__baru__">+ Barang baru (isi sendiri)</option>' +
    sistem.daftarBarang
      .filter(b => b.aktif)
      .sort((a, b) => a.nama.localeCompare(b.nama))
      .map(b => '<option value="' + b.kode + '">' + amankanTeks(b.nama) +
        " (stok " + b.stok + " " + b.satuan + ")</option>").join("");
  const kategoriTerpilih = $("bmKategoriBaru").value;
  $("bmKategoriBaru").innerHTML = sistem.daftarKategori
    .map(k => '<option value="' + k.id + '">' + amankanTeks(k.nama) + "</option>").join("");
  if (kategoriTerpilih) $("bmKategoriBaru").value = kategoriTerpilih;
  if (barangTerpilih === "__baru__" || (barangTerpilih && sistem.cariBarang(barangTerpilih))) {
    $("bmBarang").value = barangTerpilih;
  }
  perbaruiInfoBarangMasuk(false);
}
function perbaruiInfoBarangMasuk(isiHarga) {
  const barangBaru = $("bmBarang").value === "__baru__";
  $("bmBarangBaru").hidden = !barangBaru;
  if (barangBaru) {
    $("infoBarangMasuk").textContent =
      "Barang baru akan langsung masuk daftar barang, stoknya mulai dari jumlah masuk di bawah.";
    return;
  }
  const barang = sistem.cariBarang($("bmBarang").value);
  if (!barang) {
    $("infoBarangMasuk").textContent = "Belum ada barang aktif. Pilih \"+ Barang baru (isi sendiri)\" untuk menambahkannya.";
    return;
  }
  $("infoBarangMasuk").innerHTML =
    "Stok sekarang <b>" + barang.stok + " " + barang.satuan + "</b>" +
    " · harga beli terakhir <b>" + formatRupiah(barang.hargaBeli) + "</b>" +
    " · harga jual <b>" + formatRupiah(barang.hargaJual) + "</b>";
  if (isiHarga !== false) $("bmHargaBeli").value = barang.hargaBeli;
}
$("bmBarang").addEventListener("change", () => perbaruiInfoBarangMasuk(true));

function tampilkanBarangMasuk() {
  isiPilihanBarangMasuk();
  const selesai = sistem.pembelianSelesai();
  $("ringkasPembelian").textContent =
    selesai.length + " pembelian, " + formatRupiah(selesai.reduce((t, p) => t + p.total(), 0));
  $("riwayatPembelian").innerHTML = sistem.daftarPembelian.length
    ? sistem.daftarPembelian.slice(0, 15).map(p => {
      const d = p.detail[0];
      return '<li class="' + (p.status === "batal" ? "dibatalkan" : "") + '">' +
        '<div class="arah ' + (p.status === "batal" ? "batal" : "masuk") + '" aria-hidden="true">' +
          (p.status === "batal" ? "↩" : "↓") + "</div>" +
        '<div class="info"><b>' + amankanTeks(d.barang.nama) + "</b> " +
          '<span class="status ' + p.status + '">' + (p.status === "batal" ? "Dibatalkan" : "Selesai") + "</span>" +
          '<span class="keterangan">dari ' + amankanTeks(p.pemasok ? p.pemasok.nama : "pemasok lain") +
          " · " + formatRupiah(d.hargaBeli) + " per " + d.barang.satuan +
          " · total " + formatRupiah(p.total()) +
          (d.tglKedaluwarsa ? " · " + teksKedaluwarsa(d.tglKedaluwarsa).toLowerCase() : "") +
          " · oleh " + amankanTeks(p.pengguna.nama) + "</span></div>" +
        '<span class="waktu">' + formatWaktu(p.tanggal) + "</span>" +
        '<span class="jumlah positif">+' + d.jumlah + "</span>" +
        (apakahPemilik() && p.status === "selesai"
          ? '<button type="button" class="tombol-aksi bahaya" data-batal-beli="' + p.id + '">Batalkan</button>'
          : "") +
      "</li>";
    }).join("")
    : '<li class="kosong-aman">Belum ada pembelian yang tercatat.</li>';
}

$("formBarangMasuk").addEventListener("submit", e => {
  e.preventDefault();
  try {
    const pemasok = $("bmPemasok").value ? sistem.cariPemasok(Number($("bmPemasok").value)) : null;
    const jumlah = Number($("bmJumlah").value);
    const hargaBeli = Number($("bmHargaBeli").value);
    let barang;
    if ($("bmBarang").value === "__baru__") {
      barang = sistem.daftarBarangBaru(
        $("bmNamaBaru").value,
        Number($("bmKategoriBaru").value),
        $("bmSatuanBaru").value,
        Number($("bmStokMinimumBaru").value) || 0,
        hargaBeli,
        Number($("bmHargaJualBaru").value)
      );
    } else {
      barang = sistem.cariBarang($("bmBarang").value);
    }
    const tgl = $("bmKedaluwarsa").value
      ? new Date($("bmKedaluwarsa").value + "T00:00:00") : null;
    sistem.catatPembelian(pemasok, barang, jumlah, hargaBeli, tgl);
    tampilkanError("errorBarangMasuk", "");
    $("bmJumlah").value = "";
    $("bmKedaluwarsa").value = "";
    $("bmNamaBaru").value = "";
    $("bmHargaJualBaru").value = "";
    tampilkanToast(barang.nama + " bertambah " + jumlah + " " + barang.satuan +
      ", stok sekarang " + barang.stok + ".");
    segarkanSemua();
  } catch (err) {
    tampilkanError("errorBarangMasuk", err.message);
  }
});
$("riwayatPembelian").addEventListener("click", e => {
  const tombol = e.target.closest("[data-batal-beli]");
  if (!tombol) return;
  const pembelian = sistem.daftarPembelian.find(p => p.id === Number(tombol.getAttribute("data-batal-beli")));
  const d = pembelian.detail[0];
  mintaKonfirmasi(
    "Batalkan pembelian ini?",
    "Pembelian " + d.barang.nama + " sebanyak " + d.jumlah + " " + d.barang.satuan +
      " akan dibatalkan. Stoknya dikurangi lagi dan pembatalannya tercatat di riwayat. Transaksinya tidak dihapus.",
    "Ya, Batalkan",
    () => {
      sistem.batalkanPembelian(pembelian.id);
      tampilkanToast("Pembelian " + d.barang.nama + " dibatalkan, stok sudah disesuaikan.");
    }
  );
});

// ---------- Stok barang (F-06) + penyesuaian (F-05) + riwayat (F-08) ----------
function tampilkanStok() {
  // Saringan kategori
  const namaKategori = ["Semua"].concat(sistem.daftarKategori.map(k => k.nama));
  if (!namaKategori.includes(kategoriStokAktif)) kategoriStokAktif = "Semua";
  $("filterKategoriStok").innerHTML = namaKategori.map(nama =>
    '<button type="button" data-kategori-stok="' + amankanTeks(nama) + '"' +
    (nama === kategoriStokAktif ? ' class="aktif"' : "") + ">" + amankanTeks(nama) + "</button>"
  ).join("");

  $("penjelasanStok").textContent = apakahPemilik()
    ? "Cari barang, lihat stok dan harga belinya, sesuaikan stok hasil hitung fisik, atau buka riwayat keluar masuknya."
    : "Cari barang dan lihat sisa stoknya. Barang menipis ditandai kuning, yang habis ditandai merah.";

  const kata = kataCariStok.trim().toLowerCase();
  let daftar = sistem.daftarBarang.filter(b => {
    const cocokKategori = kategoriStokAktif === "Semua" || sistem.namaKategori(b) === kategoriStokAktif;
    const cocokCari = !kata || b.nama.toLowerCase().includes(kata) || b.kode.toLowerCase().includes(kata);
    // Penjaga hanya melihat barang aktif, pemilik juga melihat yang nonaktif
    const cocokAktif = apakahPemilik() || b.aktif;
    return cocokKategori && cocokCari && cocokAktif;
  });
  const pengurut = {
    "nama": (a, b) => a.nama.localeCompare(b.nama),
    "stok-rendah": (a, b) => a.stok - b.stok,
    "stok-tinggi": (a, b) => b.stok - a.stok,
    "harga-tinggi": (a, b) => b.hargaJual - a.hargaJual
  };
  daftar.sort(pengurut[urutanStok]);

  // Kolom harga beli dan aksi hanya untuk pemilik
  $("kepalaTabelStok").innerHTML = "<tr><th scope=\"col\">Barang</th><th scope=\"col\">Kategori</th>" +
    "<th scope=\"col\">Harga jual</th><th scope=\"col\">Stok</th><th scope=\"col\">Status</th>" +
    (apakahPemilik() ? "<th scope=\"col\">Aksi</th>" : "") + "</tr>";

  $("isiTabelStok").innerHTML = daftar.length ? daftar.map(b =>
    '<tr class="' + (b.aktif ? "" : "baris-nonaktif") + '">' +
      '<td class="sel-nama"><div class="nama-barang">' + amankanTeks(b.nama) + "</div>" +
        '<div class="kode-barang">' + b.kode + " · minimum " + b.stokMinimum + " " + b.satuan + "</div></td>" +
      '<td data-label="Kategori"><span class="kategori-tag">' + amankanTeks(sistem.namaKategori(b)) + "</span></td>" +
      '<td data-label="Harga Jual"><span class="harga">' + formatRupiah(b.hargaJual) +
        (apakahPemilik() ? "<small>beli " + formatRupiah(b.hargaBeli) + "</small>" : "") + "</span></td>" +
      '<td data-label="Stok"><span class="stok-angka">' + b.stok + "<small>" + b.satuan + "</small></span></td>" +
      '<td data-label="Status"><span class="status ' + b.statusStok() + '">' + namaStatus[b.statusStok()] + "</span></td>" +
      (apakahPemilik()
        ? '<td data-label="Aksi"><div class="aksi-sel">' +
            '<button type="button" class="tombol-aksi" data-riwayat-barang="' + b.kode + '">Riwayat</button>' +
            '<button type="button" class="tombol-aksi" data-sesuaikan="' + b.kode + '">Sesuaikan</button>' +
          "</div></td>"
        : "") +
    "</tr>"
  ).join("") : '<tr class="baris-kosong"><td colspan="6">Tidak ada barang yang cocok dengan pencarian ini.</td></tr>';

  $("infoJumlahStok").textContent =
    "Menampilkan " + daftar.length + " dari " + sistem.daftarBarang.length + " jenis barang";
  $("infoNilaiStok").innerHTML = apakahPemilik()
    ? "Nilai persediaan tampil: <b>" + formatRupiah(daftar.reduce((t, b) => t + b.nilaiPersediaan(), 0)) + "</b>"
    : "";
}

$("cariStok").addEventListener("input", e => {
  kataCariStok = e.target.value;
  tampilkanStok();
});
$("urutStok").addEventListener("change", e => {
  urutanStok = e.target.value;
  tampilkanStok();
});
$("filterKategoriStok").addEventListener("click", e => {
  const tombol = e.target.closest("[data-kategori-stok]");
  if (!tombol) return;
  kategoriStokAktif = tombol.getAttribute("data-kategori-stok");
  tampilkanStok();
});
$("isiTabelStok").addEventListener("click", e => {
  const tombolRiwayat = e.target.closest("[data-riwayat-barang]");
  const tombolSesuai = e.target.closest("[data-sesuaikan]");
  if (tombolRiwayat) bukaRiwayatBarang(tombolRiwayat.getAttribute("data-riwayat-barang"));
  if (tombolSesuai) bukaPenyesuaian(tombolSesuai.getAttribute("data-sesuaikan"));
});

function bukaRiwayatBarang(kode) {
  const barang = sistem.cariBarang(kode);
  const riwayat = sistem.riwayatBarang(kode);
  $("judulModalRiwayat").textContent = barang.nama;
  $("infoRiwayatBarang").innerHTML =
    barang.kode + " · stok sekarang <b>" + barang.stok + " " + barang.satuan + "</b>" +
    " · " + riwayat.length + " catatan mutasi";
  $("daftarRiwayatBarang").innerHTML = riwayat.length
    ? htmlMutasi(riwayat, false)
    : '<li class="kosong-aman">Belum ada mutasi untuk barang ini.</li>';
  bukaModal("modalRiwayatBarang");
}

function bukaPenyesuaian(kode) {
  const barang = sistem.cariBarang(kode);
  kodePenyesuaian = kode;
  $("judulModalPenyesuaian").textContent = "Sesuaikan stok " + barang.nama;
  $("infoPenyesuaian").innerHTML =
    "Stok di catatan sekarang <b>" + barang.stok + " " + barang.satuan + "</b>. " +
    "Hitung barangnya di rak, lalu isi jumlah sebenarnya.";
  $("fStokFisik").value = barang.stok;
  $("fAlasanPenyesuaian").value = "";
  tampilkanError("errorPenyesuaian", "");
  perbaruiPetunjukSelisih();
  bukaModal("modalPenyesuaian");
}
function perbaruiPetunjukSelisih() {
  const barang = sistem.cariBarang(kodePenyesuaian);
  if (!barang) return;
  const fisik = Number($("fStokFisik").value);
  if ($("fStokFisik").value === "" || isNaN(fisik)) {
    $("petunjukSelisih").textContent = "";
    return;
  }
  const selisih = fisik - barang.stok;
  $("petunjukSelisih").textContent = selisih === 0
    ? "Sama dengan catatan, tidak ada selisih."
    : "Selisih " + (selisih > 0 ? "+" : "") + selisih + " " + barang.satuan + " dari catatan.";
}
$("fStokFisik").addEventListener("input", perbaruiPetunjukSelisih);
$("formPenyesuaian").addEventListener("submit", e => {
  e.preventDefault();
  try {
    const barang = sistem.cariBarang(kodePenyesuaian);
    const selisih = sistem.sesuaikanStok(barang, Number($("fStokFisik").value), $("fAlasanPenyesuaian").value);
    tutupModal($("modalPenyesuaian"));
    tampilkanToast("Stok " + barang.nama + " disesuaikan " + (selisih > 0 ? "+" : "") + selisih +
      ", sekarang " + barang.stok + " " + barang.satuan + ".");
    segarkanSemua();
  } catch (err) {
    tampilkanError("errorPenyesuaian", err.message);
  }
});

// ---------- Konfirmasi umum ----------
function mintaKonfirmasi(judul, teks, labelTombol, aksi) {
  $("judulModalKonfirmasi").textContent = judul;
  $("teksKonfirmasi").textContent = teks;
  $("tombolYakinKonfirmasi").textContent = labelTombol;
  tampilkanError("errorKonfirmasi", "");
  aksiKonfirmasi = aksi;
  bukaModal("modalKonfirmasi");
}
$("tombolYakinKonfirmasi").addEventListener("click", () => {
  if (!aksiKonfirmasi) return;
  try {
    aksiKonfirmasi();
    aksiKonfirmasi = null;
    tutupModal($("modalKonfirmasi"));
    segarkanSemua();
  } catch (err) {
    tampilkanError("errorKonfirmasi", err.message);
  }
});

// ---------- Data master (F-02, pemilik) ----------
document.querySelectorAll("[data-tab-master]").forEach(tombol => {
  tombol.addEventListener("click", () => {
    tabMasterAktif = tombol.getAttribute("data-tab-master");
    document.querySelectorAll("[data-tab-master]").forEach(b =>
      b.classList.toggle("aktif", b === tombol));
    $("panelMasterBarang").hidden = tabMasterAktif !== "barang";
    $("panelMasterKategori").hidden = tabMasterAktif !== "kategori";
    $("panelMasterPemasok").hidden = tabMasterAktif !== "pemasok";
  });
});

function tampilkanDataMaster() {
  $("isiMasterBarang").innerHTML = sistem.daftarBarang.length
    ? sistem.daftarBarang.slice().sort((a, b) => a.nama.localeCompare(b.nama)).map(b =>
      '<tr class="' + (b.aktif ? "" : "baris-nonaktif") + '">' +
        '<td class="sel-nama"><div class="nama-barang">' + amankanTeks(b.nama) + "</div>" +
          '<div class="kode-barang">' + b.kode + "</div></td>" +
        '<td data-label="Kategori"><span class="kategori-tag">' + amankanTeks(sistem.namaKategori(b)) + "</span></td>" +
        '<td data-label="Harga"><span class="harga">' + formatRupiah(b.hargaJual) +
          "<small>beli " + formatRupiah(b.hargaBeli) + "</small></span></td>" +
        '<td data-label="Stok"><span class="stok-angka">' + b.stok + "<small>" + b.satuan + "</small></span></td>" +
        '<td data-label="Status"><span class="status ' + b.statusStok() + '">' + namaStatus[b.statusStok()] + "</span></td>" +
        '<td data-label="Aksi"><div class="aksi-sel">' +
          '<button type="button" class="tombol-aksi" data-ubah-barang="' + b.kode + '">Ubah</button>' +
          (b.aktif
            ? '<button type="button" class="tombol-aksi bahaya" data-nonaktifkan-barang="' + b.kode + '">Nonaktifkan</button>'
            : '<button type="button" class="tombol-aksi" data-aktifkan-barang="' + b.kode + '">Aktifkan lagi</button>') +
        "</div></td>" +
      "</tr>"
    ).join("")
    : '<tr class="baris-kosong"><td colspan="6">Belum ada barang. Tambahkan barang pertama lewat tombol di atas.</td></tr>';

  $("isiMasterKategori").innerHTML = sistem.daftarKategori.length
    ? sistem.daftarKategori.map(k => {
      const barangKategori = sistem.daftarBarang.filter(b => b.kategoriId === k.id);
      return "<tr>" +
        '<td class="sel-nama"><div class="nama-barang">' + amankanTeks(k.nama) + "</div></td>" +
        '<td data-label="Jenis Barang">' + barangKategori.length + " jenis</td>" +
        '<td data-label="Total Unit">' + formatAngka(barangKategori.reduce((t, b) => t + b.stok, 0)) + " unit</td>" +
        '<td data-label="Aksi"><div class="aksi-sel">' +
          '<button type="button" class="tombol-aksi" data-ubah-kategori="' + k.id + '">Ubah</button>' +
          '<button type="button" class="tombol-aksi bahaya" data-hapus-kategori="' + k.id + '">Hapus</button>' +
        "</div></td></tr>";
    }).join("")
    : '<tr class="baris-kosong"><td colspan="4">Belum ada kategori.</td></tr>';

  $("isiMasterPemasok").innerHTML = sistem.daftarPemasok.length
    ? sistem.daftarPemasok.map(p => {
      const jumlahBeli = sistem.daftarPembelian.filter(pb => pb.pemasok && pb.pemasok.id === p.id).length;
      return "<tr>" +
        '<td class="sel-nama"><div class="nama-barang">' + amankanTeks(p.nama) + "</div></td>" +
        '<td data-label="Telepon">' + amankanTeks(p.telepon || "-") + "</td>" +
        '<td data-label="Alamat">' + amankanTeks(p.alamat || "-") + "</td>" +
        '<td data-label="Pembelian">' + jumlahBeli + " kali</td>" +
        '<td data-label="Aksi"><div class="aksi-sel">' +
          '<button type="button" class="tombol-aksi" data-ubah-pemasok="' + p.id + '">Ubah</button>' +
          '<button type="button" class="tombol-aksi bahaya" data-hapus-pemasok="' + p.id + '">Hapus</button>' +
        "</div></td></tr>";
    }).join("")
    : '<tr class="baris-kosong"><td colspan="5">Belum ada pemasok.</td></tr>';
}

// Form barang
function isiPilihanKategoriForm() {
  $("fKategoriBarang").innerHTML = sistem.daftarKategori.map(k =>
    '<option value="' + k.id + '">' + amankanTeks(k.nama) + "</option>").join("");
}
$("tombolTambahBarang").addEventListener("click", () => {
  kodeBarangDiedit = null;
  $("judulModalBarang").textContent = "Tambah barang baru";
  $("kolomStokAwal").hidden = false;
  $("formBarang").reset();
  $("fStokAwal").value = 0;
  isiPilihanKategoriForm();
  tampilkanError("errorBarang", "");
  bukaModal("modalBarang");
});
$("isiMasterBarang").addEventListener("click", e => {
  const ubah = e.target.closest("[data-ubah-barang]");
  const nonaktif = e.target.closest("[data-nonaktifkan-barang]");
  const aktif = e.target.closest("[data-aktifkan-barang]");
  if (ubah) {
    const b = sistem.cariBarang(ubah.getAttribute("data-ubah-barang"));
    kodeBarangDiedit = b.kode;
    $("judulModalBarang").textContent = "Ubah " + b.nama;
    $("kolomStokAwal").hidden = true; // stok diubah lewat barang masuk atau penyesuaian
    isiPilihanKategoriForm();
    $("fNamaBarang").value = b.nama;
    $("fKategoriBarang").value = b.kategoriId;
    $("fSatuanBarang").value = b.satuan;
    $("fStokMinimum").value = b.stokMinimum;
    $("fHargaBeliBarang").value = b.hargaBeli;
    $("fHargaJualBarang").value = b.hargaJual;
    tampilkanError("errorBarang", "");
    bukaModal("modalBarang");
  } else if (nonaktif) {
    const b = sistem.cariBarang(nonaktif.getAttribute("data-nonaktifkan-barang"));
    mintaKonfirmasi(
      "Nonaktifkan barang ini?",
      b.nama + " tidak akan muncul lagi di kasir dan daftar stok penjaga. Datanya tidak dihapus, riwayatnya tetap tersimpan dan bisa diaktifkan lagi kapan pun.",
      "Ya, Nonaktifkan",
      () => {
        sistem.aturAktifBarang(b.kode, false);
        tampilkanToast(b.nama + " dinonaktifkan.");
      }
    );
  } else if (aktif) {
    const b = sistem.cariBarang(aktif.getAttribute("data-aktifkan-barang"));
    sistem.aturAktifBarang(b.kode, true);
    tampilkanToast(b.nama + " diaktifkan lagi.");
    segarkanSemua();
  }
});
$("formBarang").addEventListener("submit", e => {
  e.preventDefault();
  try {
    const nama = $("fNamaBarang").value.trim();
    const kategoriId = Number($("fKategoriBarang").value);
    const satuan = $("fSatuanBarang").value;
    const stokMinimum = Number($("fStokMinimum").value);
    const hargaBeli = Number($("fHargaBeliBarang").value);
    const hargaJual = Number($("fHargaJualBarang").value);
    if (!nama) throw new Error("Nama barang wajib diisi.");
    if (stokMinimum < 0 || hargaBeli < 0 || hargaJual < 0) {
      throw new Error("Stok minimum dan harga tidak boleh negatif.");
    }
    if (kodeBarangDiedit) {
      sistem.ubahBarang(kodeBarangDiedit, nama, kategoriId, satuan, stokMinimum, hargaBeli, hargaJual);
      tampilkanToast("Data " + nama + " diperbarui.");
    } else {
      const stokAwal = Number($("fStokAwal").value) || 0;
      if (stokAwal < 0) throw new Error("Stok awal tidak boleh negatif.");
      const barang = sistem.tambahBarang(nama, kategoriId, satuan, stokAwal, stokMinimum, hargaBeli, hargaJual);
      tampilkanToast(barang.nama + " ditambahkan dengan kode " + barang.kode + ".");
    }
    tutupModal($("modalBarang"));
    segarkanSemua();
  } catch (err) {
    tampilkanError("errorBarang", err.message);
  }
});

// Form kategori
$("tombolTambahKategori").addEventListener("click", () => {
  idKategoriDiedit = null;
  $("judulModalKategori").textContent = "Tambah kategori";
  $("formKategori").reset();
  tampilkanError("errorKategori", "");
  bukaModal("modalKategori");
});
$("isiMasterKategori").addEventListener("click", e => {
  const ubah = e.target.closest("[data-ubah-kategori]");
  const hapus = e.target.closest("[data-hapus-kategori]");
  if (ubah) {
    const k = sistem.cariKategori(Number(ubah.getAttribute("data-ubah-kategori")));
    idKategoriDiedit = k.id;
    $("judulModalKategori").textContent = "Ubah kategori";
    $("fNamaKategori").value = k.nama;
    tampilkanError("errorKategori", "");
    bukaModal("modalKategori");
  } else if (hapus) {
    const k = sistem.cariKategori(Number(hapus.getAttribute("data-hapus-kategori")));
    mintaKonfirmasi("Hapus kategori ini?",
      "Kategori " + k.nama + " akan dihapus dari daftar.",
      "Ya, Hapus",
      () => {
        sistem.hapusKategori(k.id);
        tampilkanToast("Kategori " + k.nama + " dihapus.");
      });
  }
});
$("formKategori").addEventListener("submit", e => {
  e.preventDefault();
  try {
    const nama = $("fNamaKategori").value.trim();
    if (!nama) throw new Error("Nama kategori wajib diisi.");
    if (idKategoriDiedit) {
      sistem.ubahKategori(idKategoriDiedit, nama);
      tampilkanToast("Kategori diperbarui jadi " + nama + ".");
    } else {
      sistem.tambahKategori(nama);
      tampilkanToast("Kategori " + nama + " ditambahkan.");
    }
    tutupModal($("modalKategori"));
    segarkanSemua();
  } catch (err) {
    tampilkanError("errorKategori", err.message);
  }
});

// Form pemasok
$("tombolTambahPemasok").addEventListener("click", () => {
  idPemasokDiedit = null;
  $("judulModalPemasok").textContent = "Tambah pemasok";
  $("formPemasok").reset();
  tampilkanError("errorPemasok", "");
  bukaModal("modalPemasok");
});
$("isiMasterPemasok").addEventListener("click", e => {
  const ubah = e.target.closest("[data-ubah-pemasok]");
  const hapus = e.target.closest("[data-hapus-pemasok]");
  if (ubah) {
    const p = sistem.cariPemasok(Number(ubah.getAttribute("data-ubah-pemasok")));
    idPemasokDiedit = p.id;
    $("judulModalPemasok").textContent = "Ubah pemasok";
    $("fNamaPemasok").value = p.nama;
    $("fTeleponPemasok").value = p.telepon;
    $("fAlamatPemasok").value = p.alamat;
    tampilkanError("errorPemasok", "");
    bukaModal("modalPemasok");
  } else if (hapus) {
    const p = sistem.cariPemasok(Number(hapus.getAttribute("data-hapus-pemasok")));
    mintaKonfirmasi("Hapus pemasok ini?",
      p.nama + " akan dihapus dari daftar pemasok.",
      "Ya, Hapus",
      () => {
        sistem.hapusPemasok(p.id);
        tampilkanToast("Pemasok " + p.nama + " dihapus.");
      });
  }
});
$("formPemasok").addEventListener("submit", e => {
  e.preventDefault();
  try {
    const nama = $("fNamaPemasok").value.trim();
    if (!nama) throw new Error("Nama pemasok wajib diisi.");
    if (idPemasokDiedit) {
      sistem.ubahPemasok(idPemasokDiedit, nama, $("fTeleponPemasok").value.trim(), $("fAlamatPemasok").value.trim());
      tampilkanToast("Data pemasok " + nama + " diperbarui.");
    } else {
      sistem.tambahPemasok(nama, $("fTeleponPemasok").value.trim(), $("fAlamatPemasok").value.trim());
      tampilkanToast("Pemasok " + nama + " ditambahkan.");
    }
    tutupModal($("modalPemasok"));
    segarkanSemua();
  } catch (err) {
    tampilkanError("errorPemasok", err.message);
  }
});

// ---------- Akun pengguna (F-10, pemilik) ----------
function tampilkanPengguna() {
  $("isiTabelPengguna").innerHTML = sistem.daftarPengguna.map(p =>
    '<tr class="' + (p.aktif ? "" : "baris-nonaktif") + '">' +
      '<td class="sel-nama"><div class="nama-barang">' + amankanTeks(p.nama) + "</div>" +
        (sistem.penggunaAktif && p.id === sistem.penggunaAktif.id
          ? '<div class="kode-barang">sedang dipakai masuk</div>' : "") + "</td>" +
      '<td data-label="Username"><span class="mono">' + amankanTeks(p.username) + "</span></td>" +
      '<td data-label="Peran">' + p.labelPeran() + "</td>" +
      '<td data-label="Status"><span class="status ' + (p.aktif ? "aman" : "nonaktif") + '">' +
        (p.aktif ? "Aktif" : "Nonaktif") + "</span></td>" +
      '<td data-label="Aksi"><div class="aksi-sel">' +
        '<button type="button" class="tombol-aksi" data-ubah-pengguna="' + p.id + '">Ubah</button>' +
        (p.aktif
          ? '<button type="button" class="tombol-aksi bahaya" data-nonaktifkan-pengguna="' + p.id + '">Nonaktifkan</button>'
          : '<button type="button" class="tombol-aksi" data-aktifkan-pengguna="' + p.id + '">Aktifkan lagi</button>') +
      "</div></td>" +
    "</tr>"
  ).join("");
}
$("tombolTambahPengguna").addEventListener("click", () => {
  idPenggunaDiedit = null;
  $("judulModalPengguna").textContent = "Tambah akun";
  $("formPengguna").reset();
  $("labelPasswordPengguna").textContent = "Password";
  $("petunjukPassword").textContent = "Minimal 6 karakter.";
  tampilkanError("errorPengguna", "");
  bukaModal("modalPengguna");
});
$("isiTabelPengguna").addEventListener("click", e => {
  const ubah = e.target.closest("[data-ubah-pengguna]");
  const nonaktif = e.target.closest("[data-nonaktifkan-pengguna]");
  const aktif = e.target.closest("[data-aktifkan-pengguna]");
  if (ubah) {
    const p = sistem.cariPengguna(Number(ubah.getAttribute("data-ubah-pengguna")));
    idPenggunaDiedit = p.id;
    $("judulModalPengguna").textContent = "Ubah akun " + p.nama;
    $("fNamaPengguna").value = p.nama;
    $("fUsernamePengguna").value = p.username;
    $("fPeranPengguna").value = p.peran;
    $("fPasswordPengguna").value = "";
    $("labelPasswordPengguna").textContent = "Password baru (boleh kosong)";
    $("petunjukPassword").textContent = "Kosongkan kalau passwordnya tidak diganti.";
    tampilkanError("errorPengguna", "");
    bukaModal("modalPengguna");
  } else if (nonaktif) {
    const p = sistem.cariPengguna(Number(nonaktif.getAttribute("data-nonaktifkan-pengguna")));
    mintaKonfirmasi("Nonaktifkan akun ini?",
      p.nama + " (" + p.username + ") tidak akan bisa masuk lagi sampai diaktifkan kembali.",
      "Ya, Nonaktifkan",
      () => {
        sistem.aturAktifPengguna(p.id, false);
        tampilkanToast("Akun " + p.nama + " dinonaktifkan.");
      });
  } else if (aktif) {
    const p = sistem.cariPengguna(Number(aktif.getAttribute("data-aktifkan-pengguna")));
    try {
      sistem.aturAktifPengguna(p.id, true);
      tampilkanToast("Akun " + p.nama + " diaktifkan lagi.");
      segarkanSemua();
    } catch (err) {
      tampilkanToast(err.message, true);
    }
  }
});
$("formPengguna").addEventListener("submit", e => {
  e.preventDefault();
  try {
    const nama = $("fNamaPengguna").value.trim();
    const username = $("fUsernamePengguna").value.trim();
    const peran = $("fPeranPengguna").value;
    const password = $("fPasswordPengguna").value;
    if (!nama || !username) throw new Error("Nama dan username wajib diisi.");
    if (idPenggunaDiedit) {
      sistem.ubahPengguna(idPenggunaDiedit, nama, username, password, peran);
      tampilkanToast("Akun " + nama + " diperbarui.");
    } else {
      sistem.tambahPengguna(nama, username, password, peran);
      tampilkanToast("Akun " + nama + " dibuat sebagai " + (peran === "pemilik" ? "pemilik" : "penjaga warung") + ".");
    }
    tutupModal($("modalPengguna"));
    segarkanSemua();
  } catch (err) {
    tampilkanError("errorPengguna", err.message);
  }
});

// ---------- Laporan (F-09, pemilik) ----------
document.querySelectorAll("[data-laporan]").forEach(tombol => {
  tombol.addEventListener("click", () => {
    laporanAktif = tombol.getAttribute("data-laporan");
    document.querySelectorAll("[data-laporan]").forEach(b =>
      b.classList.toggle("aktif", b === tombol));
    tampilkanLaporan();
  });
});

function dataLaporan() {
  if (laporanAktif === "stok") {
    const baris = sistem.daftarBarang.slice()
      .sort((a, b) => a.nama.localeCompare(b.nama))
      .map(b => [b.kode, b.nama, sistem.namaKategori(b), b.stok, b.satuan,
        b.stokMinimum, b.hargaBeli, b.hargaJual, b.nilaiPersediaan(), namaStatus[b.statusStok()]]);
    return {
      judul: "Laporan stok",
      kepala: ["Kode", "Barang", "Kategori", "Stok", "Satuan", "Stok Minimum", "Harga Beli", "Harga Jual", "Nilai Persediaan", "Status"],
      baris: baris,
      statistik: [
        { nilai: sistem.daftarBarang.filter(b => b.aktif).length, format: formatAngka, label: "Jenis barang aktif", catatan: "dari " + sistem.daftarBarang.length + " tercatat" },
        { nilai: sistem.daftarBarang.filter(b => b.aktif).reduce((t, b) => t + b.stok, 0), format: formatAngka, label: "Total unit stok", catatan: "dari seluruh kategori" },
        { nilai: sistem.totalNilaiPersediaan(), format: formatRupiah, label: "Nilai persediaan", catatan: "stok dikali harga beli" }
      ],
      kaki: "Total nilai persediaan barang aktif: " + formatRupiah(sistem.totalNilaiPersediaan()),
      grafik: true
    };
  }
  if (laporanAktif === "pembelian") {
    const selesai = sistem.pembelianSelesai();
    const baris = sistem.daftarPembelian.map(p => {
      const d = p.detail[0];
      return [p.id, formatTanggal(p.tanggal), p.pemasok ? p.pemasok.nama : "-",
        d.barang.nama, d.jumlah, d.barang.satuan, d.hargaBeli, p.total(),
        d.tglKedaluwarsa ? formatTanggal(d.tglKedaluwarsa) : "-",
        p.pengguna.nama, p.status];
    });
    return {
      judul: "Laporan pembelian (barang masuk)",
      kepala: ["ID", "Tanggal", "Pemasok", "Barang", "Jumlah", "Satuan", "Harga Beli", "Total", "Kedaluwarsa", "Dicatat Oleh", "Status"],
      baris: baris,
      statistik: [
        { nilai: selesai.length, format: formatAngka, label: "Pembelian selesai", catatan: "yang dibatalkan tidak dihitung" },
        { nilai: selesai.reduce((t, p) => t + p.detail[0].jumlah, 0), format: formatAngka, label: "Unit masuk", catatan: "dari pembelian selesai" },
        { nilai: selesai.reduce((t, p) => t + p.total(), 0), format: formatRupiah, label: "Total belanja stok", catatan: "dari pembelian selesai" }
      ],
      kaki: "Total belanja stok dari pembelian selesai: " +
        formatRupiah(selesai.reduce((t, p) => t + p.total(), 0)),
      grafik: false
    };
  }
  if (laporanAktif === "penjualan") {
    const selesai = sistem.penjualanSelesai();
    const baris = [];
    for (const p of sistem.daftarPenjualan) {
      for (const d of p.detail) {
        baris.push([p.noNota, formatTanggal(p.tanggal), d.barang.nama, d.jumlah,
          d.hargaJual, d.subtotal(), p.total(), p.bayar, p.kembalian(),
          p.pengguna.nama, p.status]);
      }
    }
    return {
      judul: "Laporan penjualan",
      kepala: ["No Nota", "Tanggal", "Barang", "Jumlah", "Harga Jual", "Subtotal", "Total Nota", "Bayar", "Kembali", "Dicatat Oleh", "Status"],
      baris: baris,
      statistik: [
        { nilai: selesai.length, format: formatAngka, label: "Penjualan selesai", catatan: "yang dibatalkan tidak dihitung" },
        { nilai: selesai.reduce((t, p) => t + p.jumlahItem(), 0), format: formatAngka, label: "Item terjual", catatan: "dari penjualan selesai" },
        { nilai: selesai.reduce((t, p) => t + p.total(), 0), format: formatRupiah, label: "Total omzet", catatan: "dari penjualan selesai" }
      ],
      kaki: "Total omzet dari penjualan selesai: " +
        formatRupiah(selesai.reduce((t, p) => t + p.total(), 0)),
      grafik: false
    };
  }
  // Laba kotor: Σ (harga jual - harga beli) x jumlah, penjualan selesai saja
  const perBarang = sistem.labaPerBarang();
  const baris = perBarang.map(r => [r.barang.kode, r.barang.nama, r.terjual,
    r.omzet, r.modal, r.laba]);
  const omzet = perBarang.reduce((t, r) => t + r.omzet, 0);
  const modal = perBarang.reduce((t, r) => t + r.modal, 0);
  return {
    judul: "Laporan laba kotor",
    kepala: ["Kode", "Barang", "Terjual", "Omzet", "Modal", "Laba Kotor"],
    baris: baris,
    statistik: [
      { nilai: omzet, format: formatRupiah, label: "Total omzet", catatan: "penjualan selesai" },
      { nilai: modal, format: formatRupiah, label: "Total modal", catatan: "harga beli saat transaksi" },
      { nilai: sistem.labaKotorTotal(), format: formatRupiah, label: "Laba kotor", catatan: "omzet dikurangi modal" }
    ],
    kaki: "Laba kotor dihitung dari penjualan selesai: jumlah (harga jual dikurangi harga beli) dikali jumlah terjual.",
    grafik: false
  };
}

function tampilkanLaporan() {
  const data = dataLaporan();
  $("judulLaporan").textContent = data.judul;
  $("statistikLaporan").innerHTML = data.statistik.map(k =>
    '<div class="kartu-stat"><div class="angka" data-nilai="' + k.nilai + '">0</div>' +
    '<div class="label">' + k.label + '</div><div class="catatan">' + k.catatan + "</div></div>"
  ).join("");
  $("statistikLaporan").querySelectorAll(".angka").forEach((el, i) => {
    animasiAngka(el, data.statistik[i].nilai, data.statistik[i].format);
  });

  // Grafik nilai persediaan per kategori hanya di laporan stok
  if (data.grafik) {
    const ringkasan = sistem.ringkasanKategori();
    const terbesar = Math.max.apply(null, ringkasan.map(r => r.nilai).concat([1]));
    $("grafikLaporan").innerHTML =
      '<p class="subjudul" style="margin-bottom:8px">Nilai persediaan per kategori</p>' +
      ringkasan.map(r =>
        '<div class="batang-baris"><span class="nama">' + amankanTeks(r.kategori) + "</span>" +
        '<div class="jalur"><div class="isi-batang" data-lebar="' + (r.nilai / terbesar * 100) + '"></div></div>' +
        '<span class="nilai">' + formatRupiah(r.nilai) + "</span></div>"
      ).join("") + '<div style="height:16px"></div>';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.querySelectorAll("#grafikLaporan .isi-batang").forEach(b => {
        b.style.width = b.getAttribute("data-lebar") + "%";
      });
    }));
  } else {
    $("grafikLaporan").innerHTML = "";
  }

  $("kepalaTabelLaporan").innerHTML =
    "<tr>" + data.kepala.map(k => '<th scope="col">' + amankanTeks(k) + "</th>").join("") + "</tr>";
  const kolomUang = ["Harga Beli", "Harga Jual", "Nilai Persediaan", "Total", "Subtotal",
    "Total Nota", "Bayar", "Kembali", "Omzet", "Modal", "Laba Kotor"];
  $("isiTabelLaporan").innerHTML = data.baris.length ? data.baris.map(baris =>
    "<tr>" + baris.map((sel, i) => {
      const label = data.kepala[i];
      const isi = kolomUang.includes(label) && typeof sel === "number"
        ? '<span class="harga">' + formatRupiah(sel) + "</span>"
        : label === "Status"
          ? '<span class="status ' + (sel === "batal" ? "batal" : sel === "selesai" ? "selesai" : "") + '">' +
            amankanTeks(sel === "batal" ? "Dibatalkan" : sel === "selesai" ? "Selesai" : sel) + "</span>"
          : amankanTeks(sel);
      return '<td data-label="' + amankanTeks(label) + '"' +
        (i === 0 || (laporanAktif !== "stok" && i === 2) ? ' class="sel-nama"' : "") + ">" + isi + "</td>";
    }).join("") + "</tr>"
  ).join("") : '<tr class="baris-kosong"><td colspan="' + data.kepala.length + '">Belum ada data untuk laporan ini.</td></tr>';
  $("kakiLaporan").textContent = data.kaki;
}

$("tombolUnduhCsv").addEventListener("click", () => {
  const data = dataLaporan();
  const kutip = sel => '"' + String(sel).replace(/"/g, '""') + '"';
  const isiCsv = [data.kepala].concat(data.baris)
    .map(baris => baris.map(kutip).join(";")).join("\r\n");
  const blob = new Blob(["\ufeff" + isiCsv], { type: "text/csv;charset=utf-8" });
  const tautan = document.createElement("a");
  tautan.href = URL.createObjectURL(blob);
  tautan.download = "laporan-" + laporanAktif + "-warung-chan.csv";
  document.body.appendChild(tautan);
  tautan.click();
  tautan.remove();
  setTimeout(() => URL.revokeObjectURL(tautan.href), 2000);
  tampilkanToast(data.judul + " diunduh sebagai CSV.");
});


// ---------- Menyegarkan semua tampilan ----------
function segarkanSemua() {
  if (!sistem.penggunaAktif) return;
  tampilkanDashboard();
  tampilkanKasir();
  tampilkanBarangMasuk();
  tampilkanStok();
  if (apakahPemilik()) {
    tampilkanDataMaster();
    tampilkanLaporan();
    tampilkanPengguna();
  }
}

// Tanggal hari ini di bilah atas
$("tanggalHariIni").textContent = new Date().toLocaleDateString("id-ID", {
  weekday: "long", day: "numeric", month: "long", year: "numeric"
});
