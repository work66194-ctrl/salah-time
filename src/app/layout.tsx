import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import TopNav from "@/components/TopNav";
import Footer from "@/components/Footer";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Salah Time | Worldwide Mosque & Prayer Times Directory",
  description: "Accurate Islamic prayer timings, Jamat schedules, and mosque directory worldwide. Find Iqamah times and discover nearby mosques easily.",
};

export const viewport: Viewport = {
  themeColor: "#047A55",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={outfit.className}>
        {/* 3D Animated Background */}
        <div className="bg-canvas">
          <div className="bg-orb bg-orb-1" />
          <div className="bg-orb bg-orb-2" />
          <div className="bg-orb bg-orb-3" />
          <div className="bg-orb bg-orb-4" />
          <div className="bg-diamond bg-diamond-1" />
          <div className="bg-diamond bg-diamond-2" />
          <div className="bg-diamond bg-diamond-3" />
          <div className="bg-grid">
            <div className="bg-grid-inner" />
          </div>
        </div>
        <TopNav />
        <div className="app-container">
          {children}
        </div>
        <Footer />
      </body>
    </html>
  );
}
