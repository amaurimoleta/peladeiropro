import type { NextConfig } from "next";

// Cabeçalhos de segurança para todas as páginas:
// - ninguém coloca o app dentro de outro site (clickjacking);
// - o navegador não "adivinha" o tipo de arquivo;
// - o endereço completo não vaza para sites externos;
// - microfone só para o copiloto por voz, no próprio app.
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), geolocation=(), payment=(), usb=(), microphone=(self)" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
