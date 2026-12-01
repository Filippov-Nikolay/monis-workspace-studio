import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { RESTORE_GUARD_SCRIPT } from "@/lib/saved-setup";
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
  themeColor: "#F5F5F4",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The guard script may set data-restoring on <html> before React hydrates.
    <html lang="en" className={`${sans.variable} ${display.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.dataset.loading="1";setTimeout(function(){delete document.documentElement.dataset.loading},8000)' }} />
        <script dangerouslySetInnerHTML={{ __html: RESTORE_GUARD_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
