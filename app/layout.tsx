import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { env } from "@/lib/env";

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${env.collegeShortName}+ · Campus events, polls & announcements — no login needed`,
    template: `%s · ${env.collegeShortName}+`,
  },
  description:
    "Paavai+ by NISHIV is a college platform for events, anonymous polls and announcements. Browse and participate without an account.",
  applicationName: "Paavai+ by NISHIV",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#ffe17c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={sans.variable}>
      <body className="min-h-dvh bg-paper text-ink">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-paper"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
