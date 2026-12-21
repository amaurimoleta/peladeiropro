import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed, Teko } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { I18nProvider } from "@/lib/i18n/provider";
import "./globals.css";

// Barlow (texto) e Barlow Condensed (títulos e números): família de placar e camisa de time.
const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

// Teko: só no card do jogador (números e nome), estilo placar eletrônico.
const teko = Teko({
  variable: "--font-teko",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: 'PeladeiroPro - Gestão de Tesouraria para Peladas',
    template: '%s | PeladeiroPro',
  },
  description: 'Gerencie mensalidades, despesas e prestação de contas do seu grupo de futebol. Grátis para sempre.',
  keywords: ['pelada', 'futebol', 'tesouraria', 'mensalidade', 'gestão financeira', 'grupo de futebol', 'peladeiro', 'controle financeiro', 'prestação de contas'],
  authors: [{ name: 'PeladeiroPro' }],
  creator: 'PeladeiroPro',
  metadataBase: new URL('https://peladeiropro.com.br'),
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: 'https://peladeiropro.com.br',
    siteName: 'PeladeiroPro',
    title: 'PeladeiroPro - Agora o seu grupo também pode ser uma SAF',
    description: 'Chega de cobrar no WhatsApp e anotar no caderninho. Gerencie mensalidades, despesas e preste contas com transparência.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'PeladeiroPro - Gestão de Tesouraria para Peladas',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PeladeiroPro - Gestão de Tesouraria para Peladas',
    description: 'Gerencie mensalidades, despesas e prestação de contas do seu grupo de futebol.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {},
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0D0F26' };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${barlow.variable} ${barlowCondensed.variable} ${teko.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="PeladeiroPro" />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        {process.env.VERCEL_ENV === 'preview' && (
          <div role="alert" className="sticky top-0 z-[60] bg-[#D6002F] px-4 py-1.5 text-center text-sm font-semibold text-white">
            Prévia de teste ligada ao banco real: o que você salvar aqui vale de verdade.
          </div>
        )}
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} storageKey="peladeiro-tema">
          <I18nProvider>
            {children}
          </I18nProvider>
          <Toaster richColors position="top-right" />
        </ThemeProvider>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', () => {
                  navigator.serviceWorker.register('/sw.js')
                    .then((reg) => console.log('SW registered:', reg.scope))
                    .catch((err) => console.log('SW registration failed:', err));
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
