import type { Metadata } from "next";
import { Source_Serif_4, Public_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import SessionProvider from "@/components/SessionProvider";
import Navbar from "@/components/Navbar";

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-serif",
});

const publicSans = Public_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "SecureLedger — Account Ledger & Transaction Screening",
  description:
    "Simulated personal transaction ledger with rule-based fraud screening and admin review.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${sourceSerif.variable} ${publicSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-paper text-ink font-sans min-h-screen flex flex-col antialiased selection:bg-paper-2 selection:text-ink">
        <SessionProvider>
          <Navbar />
          <main className="flex-1 max-w-[1100px] w-full mx-auto px-4 sm:px-6 py-8">
            {children}
          </main>
          <footer className="border-t border-line bg-paper py-5 text-xs text-ink-2">
            <div className="max-w-[1100px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p>SecureLedger — Simulated ledger and rule-based screening demo</p>
              <p className="font-mono text-[11px]">Currency: INR (simulated)</p>
            </div>
          </footer>
        </SessionProvider>
      </body>
    </html>
  );
}
