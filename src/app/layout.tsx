import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "./providers";

import type { Viewport } from "next";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0F5132",
};

export const metadata: Metadata = {
  title: "Masjid-e-Firdouse | Live Prayer Timings",
  description: "Modern, premium, mobile-first Islamic prayer timings, live countdown, daily hadith, and announcements portal for Masjid-e-Firdouse.",
  manifest: "/manifest.json",
  icons: {
    icon: "/images/mosque_icon.svg",
    apple: "/images/mosque_icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Masjid Firdouse",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#F8F6F1] dark:bg-[#07140b] text-gray-800 dark:text-gray-100 min-h-screen transition-colors duration-300`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
