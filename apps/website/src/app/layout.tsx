import type { Metadata } from "next";
import { Manrope, Newsreader } from "next/font/google";
import { PageShell } from "@growexa/ui";
import { Analytics } from "../components/analytics";
import { SiteFooter } from "../components/site-footer";
import { SiteHeader } from "../components/site-header";
import { pageMetadata } from "../lib/seo";
import { SITE_NAME } from "../lib/site";
import "./globals.css";

const display = Newsreader({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const sans = Manrope({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  ...pageMetadata({
    title: SITE_NAME,
    description: "Agency services and commercial SaaS growth tools from Growexa.",
    path: "/",
  }),
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  icons: {
    icon: "/brand/favicon.svg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>
        <PageShell className="flex min-h-screen flex-col">
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </PageShell>
        <Analytics />
      </body>
    </html>
  );
}
