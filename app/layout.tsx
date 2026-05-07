import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
});

export const viewport: Viewport = {
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Lam Vy Decor — Quản Trị",
  description: "Hệ thống quản trị nội bộ của Lam Vy Decor",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={inter.variable} suppressHydrationWarning>
      <body
        className="min-h-screen bg-bg-secondary font-[family-name:var(--font-inter)] text-text-primary"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
