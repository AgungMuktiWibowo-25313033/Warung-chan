"use strict";

// ---------- Format angka, uang, dan tanggal ----------
function formatRupiah(n) { return "Rp" + Math.round(n).toLocaleString("id-ID"); }
function formatAngka(n) { return Math.round(n).toLocaleString("id-ID"); }
function formatTanggal(t) {
  return t.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}
function formatWaktu(tanggal) {
  const hariIni = new Date(); hariIni.setHours(0, 0, 0, 0);
  const t = new Date(tanggal); t.setHours(0, 0, 0, 0);
  const selisih = Math.round((hariIni - t) / 86400000);
  const jam = tanggal.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(".", ":");
  if (selisih === 0) return "Hari ini, " + jam;
  if (selisih === 1) return "Kemarin, " + jam;
  return tanggal.toLocaleDateString("id-ID", { day: "numeric", month: "short" }) + ", " + jam;
}
function sisaHari(tanggal) {
  const hariIni = new Date(); hariIni.setHours(0, 0, 0, 0);
  const t = new Date(tanggal); t.setHours(0, 0, 0, 0);
  return Math.round((t - hariIni) / 86400000);
}
function teksKedaluwarsa(tanggal) {
  const sisa = sisaHari(tanggal);
  if (sisa < 0) return "Sudah kedaluwarsa " + Math.abs(sisa) + " hari lalu (" + formatTanggal(tanggal) + ")";
  if (sisa === 0) return "Kedaluwarsa hari ini (" + formatTanggal(tanggal) + ")";
  return "Kedaluwarsa " + sisa + " hari lagi (" + formatTanggal(tanggal) + ")";
}
function amankanTeks(teks) {
  return String(teks == null ? "" : teks).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const namaStatus = { aman: "Aman", menipis: "Menipis", habis: "Habis", nonaktif: "Nonaktif" };
