import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Growexa Dashboard",
  description: "Customer dashboard shell",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
