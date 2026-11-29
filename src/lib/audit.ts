import type { KategoriLog, Prisma, PrismaClient } from "@prisma/client";
import { db } from "./db";

type Tx = Prisma.TransactionClient | PrismaClient;

export interface CatatLog {
  userId: number | null;
  kategori: KategoriLog;
  deskripsi: string;
  entitas?: string;
  entitasId?: number;
  detail?: Prisma.InputJsonValue;
}

export async function catatLog(log: CatatLog, tx: Tx = db) {
  await tx.auditLog.create({ data: log });
}
