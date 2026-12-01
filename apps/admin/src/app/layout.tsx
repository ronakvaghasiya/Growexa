import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Growexa Admin",
  description: "Super admin shell",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
