import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sleep Agent",
  description: "AI sleep optimization for students.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <header className="border-b border-white/5 bg-ink-950/80 backdrop-blur sticky top-0 z-10">
          <div className="max-w-5xl mx-auto px-5 py-3 flex items-center justify-between">
            <Link href="/" className="font-semibold tracking-tight">
              sleep<span className="text-accent">.</span>agent
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              <Link href="/dashboard" className="px-3 py-1.5 rounded hover:bg-white/5">Dashboard</Link>
              <Link href="/chat" className="px-3 py-1.5 rounded hover:bg-white/5">Chat</Link>
              <Link href="/exam" className="px-3 py-1.5 rounded hover:bg-white/5">Exam</Link>
              <Link href="/log" className="px-3 py-1.5 rounded hover:bg-white/5">Log</Link>
              <Link href="/onboarding" className="px-3 py-1.5 rounded hover:bg-white/5">Profile</Link>
            </nav>
          </div>
        </header>
        <main className="max-w-5xl mx-auto px-5 py-8">{children}</main>
      </body>
    </html>
  );
}
