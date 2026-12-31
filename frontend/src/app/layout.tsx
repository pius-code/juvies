import type { Metadata, Viewport } from "next";
import { Geist_Mono, Instrument_Serif, Inter, Plus_Jakarta_Sans } from "next/font/google";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";
import { TvNavigationProvider } from "@/components/TvNavigationProvider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  weight: ["600", "700"],
  subsets: ["latin"],
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-editorial",
  weight: ["400"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  weight: ["400", "500"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Juvies — Self-Hosted Streaming for Samsung Smart TV",
  description:
    "Forward personal videos to your private Telegram bot and stream them straight to a 15 KB standalone Samsung Smart TV app.",
  robots: {
    index: false,
    follow: false,
  },
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Juvies",
  },
};

export const viewport: Viewport = {
  themeColor: "#F6F5F2",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${plusJakarta.variable} ${instrumentSerif.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F5F5F7] text-[#16131A] selection:bg-[#FF6B3D]/20 selection:text-[#0E0E0E]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-[#0E0E0E] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[#F6F5F2] focus:outline-none focus:ring-2 focus:ring-[#0E0E0E] focus:ring-offset-2"
        >
          Skip to main content
        </a>
        <ServiceWorkerRegistrar />
        <TvNavigationProvider />
        {children}
      </body>
    </html>
  );
}
