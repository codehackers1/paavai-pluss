"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  IconChart,
  IconCalendar,
  IconMegaphone,
  IconPoll,
  IconSettings,
  IconShield,
  IconTrophy,
  IconUsers,
} from "@/components/ui/icons";

const ITEMS = [
  { label: "Dashboard", href: "/admin", icon: IconChart },
  { label: "Events", href: "/admin/events", icon: IconCalendar },
  { label: "Hackathons", href: "/admin/hackathons", icon: IconTrophy },
  { label: "Polls", href: "/admin/polls", icon: IconPoll },
  { label: "Announcements", href: "/admin/announcements", icon: IconMegaphone },
  { label: "Analytics", href: "/admin/analytics", icon: IconChart },
  { label: "Participation", href: "/admin/participation", icon: IconUsers },
  { label: "Audit log", href: "/admin/audit", icon: IconShield },
  { label: "Settings", href: "/admin/settings", icon: IconSettings },
] as const;

export function AdminNav() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <nav
      aria-label="Administration"
      className="flex gap-1.5 overflow-x-auto rounded-2xl border-2 border-black bg-white p-2 neo-shadow-sm lg:flex-col lg:overflow-visible"
    >
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2.5 rounded-xl border-2 px-3 py-2 text-sm font-bold transition-colors",
              active
                ? "border-black bg-[#171e19] text-[#ffe17c]"
                : "border-transparent text-black/70 hover:border-black hover:bg-[#ffe17c] hover:text-black",
            )}
          >
            <Icon className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
