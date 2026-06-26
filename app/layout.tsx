import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cosette Kiosk OS",
  description: "Multi-tenant AI retail kiosk platform."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
