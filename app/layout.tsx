import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { SITE } from "@/lib/site";
import "./globals.css";

const sans = Figtree({ subsets: ["latin"], variable: "--sans" });
// Runs before first paint, so a folded menu doesn't flash open.
const SIDE = `try{if(localStorage.getItem("canary.side")==="mini")document.documentElement.dataset.side="mini"}catch{}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Canary: what would your Solana token really sell for?", template: "%s | Canary" },
  description: "Paste any Solana token and see what you could actually get for it, in plain English. Free, no sign-up.",
};

export const viewport: Viewport = { themeColor: "#0d0b13", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: SIDE }} />
        <a className="skip" href="#main">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
