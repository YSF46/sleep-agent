"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/chat", label: "Chat" },
  { href: "/exam", label: "Exam" },
  { href: "/log", label: "Log" },
  { href: "/onboarding", label: "Profil" },
];

export default function Nav() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-20 border-b border-cream/5 bg-wine-950/70 backdrop-blur-xl">
      <div className="max-w-5xl mx-auto px-5 sm:px-6 py-3.5 flex items-center justify-between">
        <Link href="/" className="group flex items-center gap-1.5">
          <span className="serif-display text-xl font-medium text-cream">sleep</span>
          <span className="text-champagne text-xl">·</span>
          <span className="serif-display text-xl font-light italic text-champagne-soft group-hover:text-champagne transition-colors">agent</span>
        </Link>
        <nav className="flex items-center gap-0.5 text-sm">
          {NAV.map((item) => {
            const active = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="relative px-3 py-1.5 rounded-full transition-colors hover:text-champagne"
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 bg-champagne/10 border border-champagne/20 rounded-full"
                    transition={{ type: "spring", stiffness: 400, damping: 36 }}
                  />
                )}
                <span className={`relative ${active ? "text-champagne" : "text-cream-muted"}`}>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
