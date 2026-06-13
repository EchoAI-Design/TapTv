"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const NAV = ["Product", "Canvas", "Workflow", "Templates", "Pricing", "Community"];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-3"
    >
      <nav
        className={cn(
          "flex w-full max-w-6xl items-center gap-6 rounded-2xl px-4 py-2.5 transition-all duration-300",
          scrolled ? "glass-strong shadow-soft" : "border border-transparent",
        )}
      >
        <Link href="/">
          <Logo />
        </Link>
        <div className="ml-2 hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item}
              href="#"
              className="rounded-lg px-3 py-1.5 text-sm text-white/60 transition-colors hover:bg-white/6 hover:text-white"
            >
              {item}
            </Link>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/studio">
            <Button variant="ghost" size="sm">
              Login
            </Button>
          </Link>
          <Link href="/studio">
            <Button variant="primary" size="sm">
              Get Started
            </Button>
          </Link>
        </div>
      </nav>
    </motion.header>
  );
}
