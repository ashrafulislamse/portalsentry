import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

// Re-evaluate per request so coastyMode (live vs sim) reflects the current
// COASTY_API_KEY env var, not a stale static prerender.
export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "PortalSentry — Prior Auth That Survives the Chaos",
  description:
    "RPA breaks when the payer portal moves a button. Coasty reads the screen, adapts, asks a human before submitting, and files the prior authorization. Built for the Coasty Computer-Use Workflow Challenge.",
  keywords: [
    "coasty",
    "portalsentry",
    "prior authorization",
    "prior-auth",
    "rpa",
    "computer use",
    "ai agents",
    "healthcare",
    "automation",
  ],
  applicationName: "PortalSentry",
  authors: [{ name: "PortalSentry Project" }],
  category: "Health Tech / AI Agents",
  openGraph: {
    title: "PortalSentry — Prior Auth That Survives the Chaos",
    description:
      "A healthcare payer portal designed to break every automation tool. Coasty reads the screen, adapts, and asks a human before submitting.",
    type: "website",
    siteName: "PortalSentry",
  },
  twitter: {
    card: "summary_large_image",
    title: "PortalSentry — Prior Auth That Survives the Chaos",
    description:
      "RPA breaks when the portal moves a button. Coasty doesn't. A prior-auth workflow that survives a deliberately adversarial payer portal.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground font-sans">
        {children}
      </body>
    </html>
  );
}
