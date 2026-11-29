"use client";

import { useEffect } from "react";

/**
 * Animasi landing (satu komponen untuk seluruh halaman, tanpa membungkus konten server):
 * - `[data-muncul]`  → naik + memudar masuk saat masuk layar (`style="--jeda:120ms"` untuk berurutan).
 * - `[data-hitung]`  → angka berhitung naik dari 0 saat terlihat.
 * - `[data-header]`  → dapat `data-gulir` (bayangan) setelah halaman di-scroll.
 * Tanpa JS / "kurangi animasi": semua konten langsung tampil apa adanya.
 *
 * Sengaja memakai pengecekan posisi saat scroll (bukan IntersectionObserver): IO bisa telat saat
 * browser sedang berat, sehingga elemen yang dilewati cepat tidak pernah muncul. Di sini setiap
 * elemen yang posisinya sudah tercapai PASTI ditampilkan, secepat apa pun pengguna scroll.
 */
export function GerakLanding() {
  useEffect(() => {
    const html = document.documentElement;
    const header = document.querySelector<HTMLElement>("[data-header]");
    const gerak = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const hitung = (el: HTMLElement) => {
      const target = Number(el.dataset.hitung) || 0;
      const durasi = 1400;
      const mulai = performance.now();
      const langkah = (t: number) => {
        const p = Math.min(1, (t - mulai) / durasi);
        el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(langkah);
      };
      requestAnimationFrame(langkah);
    };

    let antre: HTMLElement[] = [];
    if (gerak) {
      html.classList.add("gerak");
      antre = [...document.querySelectorAll<HTMLElement>("[data-muncul], [data-hitung]")];
      // Angka yang belum terlihat dimulai dari 0; yang sudah terlewati biarkan nilai akhirnya.
      for (const el of antre) if (el.dataset.hitung !== undefined && el.getBoundingClientRect().top > window.innerHeight) el.textContent = "0";
    }

    let jadwal = 0;
    const periksa = () => {
      jadwal = 0;
      header?.toggleAttribute("data-gulir", window.scrollY > 8);
      if (antre.length === 0) return;
      const batas = window.innerHeight * 0.92;
      antre = antre.filter((el) => {
        if (el.getBoundingClientRect().top > batas) return true; // belum tercapai
        if (el.dataset.hitung !== undefined) {
          if (el.textContent === "0" && el.dataset.hitung !== "0") hitung(el);
        } else el.setAttribute("data-tampil", "");
        return false;
      });
    };
    const onScroll = () => {
      if (!jadwal) jadwal = requestAnimationFrame(periksa);
    };

    periksa();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(jadwal);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      html.classList.remove("gerak");
    };
  }, []);

  return null;
}
