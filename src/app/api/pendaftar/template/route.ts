import ExcelJS from "exceljs";
import { penggunaSaatIni } from "@/lib/auth";
import { ASNAF, KOLOM_IMPOR } from "@/lib/pendaftar";

export const runtime = "nodejs";

export async function GET() {
  if (!(await penggunaSaatIni())) return new Response("Silakan masuk.", { status: 401 });

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Pendaftar");
  ws.columns = KOLOM_IMPOR.map((k) => ({ header: k, width: Math.max(14, k.length + 4) }));
  ws.getRow(1).eachCell((c) => {
    c.font = { bold: true, color: { argb: "FF005331" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE3F1E8" } };
  });
  // Kolom teks supaya NIK 16 digit tidak berubah jadi notasi ilmiah.
  for (const i of [1, 2, 7]) ws.getColumn(i).numFmt = "@";
  ws.addRow(["3674051208850012", "3674050101120045", "Contoh Nama", "Tangerang", "1985-08-12", "P", "81284901122", "Jl. Kemiri Raya No. 14, RT 003/RW 007", "Pamulang Barat", "Pamulang", "Tangerang Selatan", "MISKIN", 5, 850000]);
  ws.getRow(2).font = { italic: true, color: { argb: "FF67716B" } };

  const ket = wb.addWorksheet("Petunjuk");
  ket.columns = [{ width: 28 }, { width: 70 }];
  [
    ["Kolom", "Aturan"],
    ["NIK, No KK", "16 digit angka. Format sel sebagai Teks."],
    ["Tanggal lahir", "YYYY-MM-DD, mis. 1985-08-12."],
    ["Jenis kelamin", "L atau P."],
    ["No HP", "Opsional. Boleh diawali 0, 62, atau 8."],
    ["Asnaf", ASNAF.join(", ")],
    ["Penghasilan per bulan", "Angka rupiah tanpa titik, mis. 850000."],
    ["Baris contoh", "Hapus baris contoh (baris 2) sebelum mengimpor."],
  ].forEach((r, i) => {
    const row = ket.addRow(r);
    if (i === 0) row.font = { bold: true };
  });

  const buf = Buffer.from(await wb.xlsx.writeBuffer());
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="Template_Impor_Pendaftar.xlsx"',
      "Cache-Control": "private, no-store",
    },
  });
}
