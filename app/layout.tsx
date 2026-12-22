import type { Metadata } from "next";
import { Fraunces, Hanken_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import SessionProvider from "@/components/SessionProvider";
import Navbar from "@/components/Navbar";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: "500",
  variable: "--font-serif",
});

const hankenGrotesk = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "SecureLedger — Account Ledger & Transaction Screening",
  description:
    "Simulated personal transaction ledger with rule\u2011based fraud screening and admin review.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${hankenGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-bg text-text font-sans min-h-screen flex flex-col antialiased">
        <SessionProvider>
          <Navbar />
          <main className="flex-1 w-full max-w-[1100px] mx-auto px-4 sm:px-6 py-8">
            {children}
          </main>
          <footer className="border-t border-line bg-bg py-5 text-xs">
            <div className="max-w-[1100px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="text-text-2">
                SecureLedger — Simulated ledger and rule&#8209;based screening
              </p>
              <p className="font-mono tabular-nums text-[11px] text-text-3">
                INR LEDGER · DEMO ENVIRONMENT
              </p>
            </div>
          </footer>
        </SessionProvider>
      </body>
    </html>
  );
}
