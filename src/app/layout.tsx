import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KathaDit | Shop with confidence",
  description: "Fashion e-commerce with fit and style decision support.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
