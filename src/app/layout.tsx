import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { RESTORE_GUARD_SCRIPT } from "@/lib/saved-setup";
import "./globals.css";

const sans = Manrope({ variable: "--font-sans-family", subsets: ["latin"] });
const display = Fraunces({
  variable: "--font-display-family",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://monis-workspace-studio-live.vercel.app"),
  title: "Monis Workspace Studio",
  description: "Build your remote-work setup in Bali: pick a desk, a chair and accessories, and see them together.",
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Monis Workspace Studio",
    url: "/",
    title: "Monis Workspace Studio — Make room for focus",
    description: "Choose your desk, chair and accessories. See your workspace come together in one room.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Monis Workspace Studio — Make room for focus",
    description: "Choose your desk, chair and accessories. See your workspace come together in one room.",
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Monis Workspace Studio — Make room for focus. An illustrated workspace with a desk, chair, monitors and accessories." }],
  },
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
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
