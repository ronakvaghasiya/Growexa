import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import { headers } from "next/headers";
import { PageShell } from "@growexa/ui";
import { readCspNonce } from "@growexa/security/headers";
import { Analytics } from "../components/analytics";
import { SiteFooter } from "../components/site-footer";
import { SiteHeader } from "../components/site-header";
import { pageMetadata } from "../lib/seo";
import { SITE_NAME } from "../lib/site";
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
  ...pageMetadata({
    title: SITE_NAME,
    description:
      "AI-powered automation, creator collaboration, and Lead CRM from Growexa.",
    path: "/",
  }),
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  icons: {
    icon: "/brand/favicon.svg",
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = readCspNonce(await headers());

  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-bg-elevated focus:px-3 focus:py-2 focus:text-sm focus:shadow"
        >
          Skip to content
        </a>
        <PageShell className="flex min-h-screen flex-col">
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </PageShell>
        <Analytics nonce={nonce} />
      </body>
    </html>
  );
}
