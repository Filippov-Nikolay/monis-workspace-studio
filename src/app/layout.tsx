import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";

const sans = Manrope({ variable: "--font-sans-family", subsets: ["latin"] });
const display = Fraunces({
  variable: "--font-display-family",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Monis Workspace Studio",
  description: "Build your remote-work setup in Bali: pick a desk, a chair and accessories, and see them together.",
};

export const viewport: Viewport = {
  themeColor: "#F6F1E8",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
