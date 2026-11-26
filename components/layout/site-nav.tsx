"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { IconClose, IconMenu } from "@/components/ui/icons";

export interface NavItem {
  label: string;
  href: string;
}

export function SiteNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      {/* Desktop */}
      <nav aria-label="Primary" className="hidden items-center gap-2 lg:flex">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className={cn(
              "rounded-lg border-2 px-3 py-1.5 text-base font-extrabold transition-colors",
              isActive(item.href)
                ? "border-black bg-white text-black neo-shadow-sm"
                : "border-transparent text-black/70 hover:border-black hover:bg-white/50 hover:text-black",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {/* Mobile trigger */}
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex size-10 items-center justify-center rounded-lg border-2 border-black bg-white text-black neo-shadow-sm lg:hidden"
      >
        {open ? <IconClose /> : <IconMenu />}
      </button>

      {/* Mobile panel */}
      {open ? (
        <div
          id="mobile-menu"
          className="fixed inset-x-0 top-20 z-40 border-b-2 border-black bg-[#ffe17c] px-5 pb-6 pt-3 lg:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(
                  "border-b-2 border-black/10 py-3 text-xl font-extrabold",
                  isActive(item.href) ? "text-black" : "text-black/70",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </>
  );
}
