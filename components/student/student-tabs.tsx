"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  IconChart,
  IconCalendar,
  IconMegaphone,
  IconPoll,
  IconTrophy,
  IconUsers,
} from "@/components/ui/icons";

const TABS = [
  { label: "Overview", href: "/student", icon: IconUsers, exact: true },
  { label: "Events", href: "/events", icon: IconCalendar, exact: false },
  { label: "Hackathons", href: "/student/hackathons", icon: IconTrophy, exact: false },
  { label: "Polls", href: "/polls", icon: IconPoll, exact: false },
  { label: "Announcements", href: "/announcements", icon: IconMegaphone, exact: false },
  { label: "Analytics", href: "/student/analytics", icon: IconChart, exact: false },
] as const;

/** Student-area tabs. Every module the portal offers, one tap away. */
export function StudentTabs() {
  const pathname = usePathname();

  const isActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    if (href === "/student/hackathons" || href === "/student/analytics") {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav
      aria-label="Student portal"
      className="flex gap-1.5 overflow-x-auto rounded-2xl border-2 border-black bg-white p-2 neo-shadow-sm"
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = isActive(tab.href, tab.exact);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-xl border-2 px-3 py-2 text-xs font-extrabold uppercase tracking-[0.06em] transition-colors",
              active
                ? "border-black bg-[#171e19] text-[#ffe17c]"
                : "border-transparent text-black/70 hover:border-black hover:bg-[#ffe17c] hover:text-black",
            )}
          >
            <Icon className="size-4" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
