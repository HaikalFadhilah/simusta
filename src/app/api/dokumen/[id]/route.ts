import { penggunaSaatIni } from "@/lib/auth";
import { db } from "@/lib/db";
import { bacaDokumen } from "@/lib/upload";

export const runtime = "nodejs";

/** Dokumen pendaftar hanya bisa dibuka pengguna yang sudah masuk. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await penggunaSaatIni();
  if (!user) return new Response("Silakan masuk.", { status: 401 });

  const { id } = await params;
  const d = await db.dokumen.findUnique({ where: { id: Number(id) || 0 } });
  if (!d) return new Response("Dokumen tidak ditemukan.", { status: 404 });

  let isi: Buffer;
  try {
    isi = await bacaDokumen(d.storageKey);
  } catch {
    return new Response("Berkas tidak ada di penyimpanan.", { status: 404 });
  }

  return new Response(new Uint8Array(isi), {
    headers: {
      "Content-Type": d.mime,
      "Content-Disposition": `inline; filename="${encodeURIComponent(d.namaFile)}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
