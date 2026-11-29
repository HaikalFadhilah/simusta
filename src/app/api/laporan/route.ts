import ExcelJS from "exceljs";
import type { JenisLaporan } from "@prisma/client";
import { penggunaSaatIni } from "@/lib/auth";
import { boleh } from "@/lib/rbac";
import { db } from "@/lib/db";
import { catatLog } from "@/lib/audit";
import { JENIS_LAPORAN, namaBerkas, susunLaporan } from "@/lib/laporan";
import { formatWaktu } from "@/lib/format";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const user = await penggunaSaatIni();
  if (!user) return new Response("Silakan masuk.", { status: 401 });
  if (!boleh(user.role, "laporan:buat")) return new Response("Akses ditolak.", { status: 403 });

  const url = new URL(req.url);
  const jenis = url.searchParams.get("jenis") as JenisLaporan;
  if (!(jenis in JENIS_LAPORAN)) return new Response("Jenis laporan tidak dikenal.", { status: 400 });
  const periode = await db.periode.findUnique({ where: { id: Number(url.searchParams.get("periode")) || 0 } });
  if (!periode) return new Response("Periode tidak ditemukan.", { status: 404 });
  const ids = (url.searchParams.get("ids") ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 5000);

  const isi = await susunLaporan(jenis, periode, ids);

  const wb = new ExcelJS.Workbook();
  wb.creator = "SIMUSTA BAZNAS";
  wb.created = new Date();
  const ws = wb.addWorksheet(JENIS_LAPORAN[jenis].berkas.replace(/_/g, " ").slice(0, 31));

  ws.addRow([isi.judul]).font = { bold: true, size: 14 };
  for (const [k, v] of isi.meta) ws.addRow([k, v]).getCell(1).font = { color: { argb: "FF67716B" } };
  ws.addRow(["Dibuat", `${formatWaktu(new Date())} oleh ${user.nama}`]).getCell(1).font = { color: { argb: "FF67716B" } };

  let lebar: number[] = [];
  for (const t of isi.tabel) {
    ws.addRow([]);
    if (t.judul) ws.addRow([t.judul]).font = { bold: true };
    const kepala = ws.addRow(t.kolom.map((k) => k.label));
    kepala.eachCell((c) => {
      c.font = { bold: true, color: { argb: "FF005331" } };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE3F1E8" } };
      c.border = { bottom: { style: "thin", color: { argb: "FFD3D8D2" } } };
    });
    for (const b of t.baris) {
      const row = ws.addRow(b);
      t.kolom.forEach((k, j) => {
        if (k.desimal !== undefined) row.getCell(j + 1).numFmt = `0.${"0".repeat(k.desimal)}`;
      });
    }
    t.kolom.forEach((k, i) => {
      lebar[i] = Math.max(lebar[i] ?? 8, k.lebar ?? 12);
    });
  }
  if (isi.catatan) {
    ws.addRow([]);
    ws.addRow([isi.catatan]).font = { italic: true, color: { argb: "FF67716B" } };
  }
  lebar = lebar.length ? lebar : [30, 30];
  ws.columns = lebar.map((w) => ({ width: w }));

  const buf = Buffer.from(await wb.xlsx.writeBuffer());
  const nama = namaBerkas(jenis, periode, "xlsx");

  await db.riwayatLaporan.create({ data: { jenis, format: "XLSX", periodeId: periode.id, userId: user.id, namaFile: nama, ukuran: buf.length } });
  await catatLog({ userId: user.id, kategori: "LAPORAN", deskripsi: `mengunduh ${JENIS_LAPORAN[jenis].judul.toLowerCase()} (Excel) periode ${periode.nama}` });

  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nama}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
