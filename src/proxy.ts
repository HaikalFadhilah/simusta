import { NextResponse, type NextRequest } from "next/server";

/** Halaman yang boleh dibuka tanpa masuk. */
const PUBLIK = new Set(["/", "/login"]);

/**
 * Penjaga ringan: tanpa cookie sesi → ke /login (kecuali halaman publik).
 * Verifikasi sebenarnya (tanda tangan, akun aktif, peran) dilakukan di server
 * pada setiap halaman dan server action lewat lib/auth.ts.
 */
export function proxy(req: NextRequest) {
  const adaSesi = req.cookies.has("spk_sesi");
  const { pathname } = req.nextUrl;

  if (!adaSesi && !PUBLIK.has(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Aset publik landing page (public/landing) dan ikon tidak melewati penjaga.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|landing/|api/).*)"],
};
