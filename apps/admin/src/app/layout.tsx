import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";

const display = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Growexa Admin",
    template: "%s · Growexa Admin",
  },
  description: "Growexa platform administration",
  icons: {
    icon: "/brand/favicon.svg",
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Opt into dynamic rendering so middleware nonce is applied to framework scripts.
  await headers();

  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
