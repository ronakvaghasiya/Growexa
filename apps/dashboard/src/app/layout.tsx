import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import { cookies, headers } from "next/headers";
import { readCspNonce } from "@growexa/security/headers";
import { ThemeProvider } from "@/components/theme-provider";
import { parseThemePreference, THEME_COOKIE } from "@/lib/theme";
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
    default: "Growexa Dashboard",
    template: "%s · Growexa",
  },
  description: "Growexa customer dashboard — CRM, automation, and growth tools",
  icons: {
    icon: "/brand/favicon.svg",
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Growexa",
    statusBarStyle: "default",
  },
};

const themeBootScript = `
(function(){
  try {
    var match = document.cookie.match(/(?:^|; )${THEME_COOKIE}=([^;]+)/);
    var pref = match ? decodeURIComponent(match[1]) : "system";
    var dark = pref === "dark" || (pref === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  } catch (e) {}
})();
`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const headerStore = await headers();
  const nonce = readCspNonce(headerStore);
  const cookieStore = await cookies();
  const initialTheme = parseThemePreference(cookieStore.get(THEME_COOKIE)?.value);

  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <ThemeProvider initialTheme={initialTheme}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
