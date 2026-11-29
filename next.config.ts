import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Form pendaftar mengunggah sampai 3 dokumen @ 2 MB lewat server action.
  experimental: {
    serverActions: { bodySizeLimit: "8mb" },
  },
  serverExternalPackages: ["exceljs", "bcryptjs"],
  poweredByHeader: false,
  // Ada package-lock.json di folder home; kunci root tracing ke folder project.
  outputFileTracingRoot: process.cwd(),
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
