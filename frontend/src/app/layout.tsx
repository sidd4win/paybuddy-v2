import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PayBuddy v2",
  description: "Send money to friends. Fast. Simple.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
