import { randomBytes } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { GalatBisnis } from "./aksi";

export const BATAS_UKURAN = 2 * 1024 * 1024; // 2 MB

const FOLDER = path.join(process.cwd(), "storage", "dokumen");

const TIPE: { mime: string; ext: string; cocok: (b: Buffer) => boolean }[] = [
  { mime: "application/pdf", ext: "pdf", cocok: (b) => b.subarray(0, 5).toString("latin1") === "%PDF-" },
  { mime: "image/jpeg", ext: "jpg", cocok: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/png", ext: "png", cocok: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
];

export function adaFile(v: FormDataEntryValue | null): v is File {
  return typeof v === "object" && v !== null && "arrayBuffer" in v && v.size > 0;
}

export interface FileTersimpan {
  storageKey: string;
  namaFile: string;
  mime: string;
  ukuran: number;
}

/** Validasi ukuran + tipe dari isi file (magic bytes), lalu simpan dengan nama acak. */
export async function simpanDokumen(file: File, label: string): Promise<FileTersimpan> {
  if (file.size > BATAS_UKURAN) throw new GalatBisnis(`${label} melebihi 2 MB.`);
  const buf = Buffer.from(await file.arrayBuffer());
  const tipe = TIPE.find((t) => t.cocok(buf));
  if (!tipe) throw new GalatBisnis(`${label} harus berupa PDF, JPG, atau PNG.`);

  await mkdir(FOLDER, { recursive: true });
  const storageKey = `${randomBytes(16).toString("hex")}.${tipe.ext}`;
  await writeFile(path.join(FOLDER, storageKey), buf);

  const namaFile = (path.basename(file.name || `dokumen.${tipe.ext}`).replace(/[^\w.\- ]+/g, "_").slice(0, 150)) || `dokumen.${tipe.ext}`;
  return { storageKey, namaFile, mime: tipe.mime, ukuran: buf.length };
}

function pathAman(storageKey: string): string {
  if (!/^[a-f0-9]{32}\.(pdf|jpg|png)$/.test(storageKey)) throw new Error("storageKey tidak valid");
  return path.join(FOLDER, storageKey);
}

export async function bacaDokumen(storageKey: string): Promise<Buffer> {
  return readFile(pathAman(storageKey));
}

export async function hapusDokumen(storageKey: string) {
  try {
    await unlink(pathAman(storageKey));
  } catch {
    // file sudah tidak ada — abaikan
  }
}
