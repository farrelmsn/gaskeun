import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "GASkeun - Sales Area Retail Bandung | Platform Mitra & Outlet LPG",
  description:
    "Sistem Informasi Pengelolaan Jaringan Agen & Outlet LPG Non-Subsidi (Bright Gas 5.5 kg, 12 kg, Canister & Elpiji 50 kg) Sales Area Retail Bandung.",
  keywords: [
    "GASkeun",
    "Mitra Agen Gas Bandung",
    "Sales Area Retail Bandung",
    "PDS MyPertamina",
    "Gas Delivery Bandung",
    "Bright Gas Bandung",
    "Outlet Gas Terdekat Bandung",
    "Agen Gas Pertamina Bandung",
    "Bright Gas 5.5 kg",
    "Bright Gas 12 kg",
  ],
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico" },
    ],
    shortcut: "/favicon.ico",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      data-site-name="GASkeun Mitra Platform"
      className="font-sans h-full antialiased scroll-smooth"
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className="min-h-full flex flex-col font-sans text-slate-800 bg-white selection:bg-[#0037B8] selection:text-white"
        suppressHydrationWarning
      >
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
