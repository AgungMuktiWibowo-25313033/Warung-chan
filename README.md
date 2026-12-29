# Warung Chan - Sistem Informasi Manajemen Stok Barang

Tugas PBO (Pemrograman Berorientasi Objek) berbasis web.

## Cara menjalankan

Buka file `index.html` dengan browser. Tidak perlu server dan tidak perlu install apa pun.
Font diambil dari Google Fonts, jadi tampilan paling pas kalau ada internet. Tanpa internet website tetap jalan, hanya font-nya kembali ke font bawaan.

Login demo:
- Pemilik: username `pemilik`, password `warung123`
- Penjaga: username `penjaga`, password `warung123`

## Struktur folder

```
warung-chan/
  index.html              Struktur halaman (login, dashboard, kasir, stok, laporan)
  css/
    style.css             Seluruh tampilan
  js/
    kelas/
      Pengguna.js         Kelas Pengguna (pemilik dan penjaga)
      Kategori.js         Kelas Kategori barang
      Pemasok.js          Kelas Pemasok
      Barang.js           Kelas Barang (stok tidak boleh negatif)
      TransaksiStok.js    Kelas catatan mutasi stok
      Pembelian.js        Kelas DetailPembelian dan Pembelian (barang masuk)
      Penjualan.js        Kelas DetailPenjualan dan Penjualan (kasir)
      ManajemenStok.js    Kelas pengelola seluruh sistem
    util.js               Format rupiah, angka, dan tanggal
    data-awal.js          Data contoh warung supaya langsung bisa didemokan
    app.js                Logika tampilan: login, dashboard, kasir, stok, laporan
  README.md               File ini
```

Urutan pemuatan script di `index.html` penting: kelas-kelas dulu, lalu `util.js`,
`data-awal.js`, terakhir `app.js`.

## Catatan

Data disimpan di memori selama halaman dibuka. Kalau halaman dimuat ulang,
data kembali ke contoh awal karena belum memakai database.
