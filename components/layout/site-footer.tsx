import Link from "next/link";
import { Container } from "@/components/layout/container";
import { publicEnv } from "@/lib/env";

const COLUMNS = [
  {
    heading: "Platform",
    links: [
      { label: "Events", href: "/events" },
      { label: "Polls", href: "/polls" },
      { label: "Announcements", href: "/announcements" },
      { label: "Hackathons", href: "/events?category=WORKSHOP" },
    ],
  },
  {
    heading: "Students",
    links: [
      { label: "Student login", href: "/student/login" },
      { label: "My profile", href: "/student" },
      { label: "Admin login", href: "/login" },
      { label: "Admin console", href: "/admin" },
    ],
  },
  {
    heading: "College",
    links: [
      { label: "About", href: "/about" },
      { label: "Privacy", href: "/privacy" },
      { label: "Accessibility", href: "/accessibility" },
    ],
  },
];

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-0 border-t-2 border-black bg-[#171e19] text-white">
      <Container className="grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-lg border-2 border-[#b7c6c2] bg-black">
              <svg
                viewBox="0 0 24 24"
                className="size-5 text-[#ffe17c]"
                fill="currentColor"
                aria-hidden
              >
                <path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5Z" />
              </svg>
            </span>
            <span className="text-2xl font-extrabold tracking-tight">
              {publicEnv.collegeShortName}
              <span className="text-[#ffe17c]">+</span>
            </span>
          </Link>
          <p className="mt-2 text-[0.75rem] font-extrabold uppercase tracking-[0.2em] text-[#b7c6c2]">
            by NISHIV
          </p>
          <p className="mt-4 max-w-xs text-sm font-medium leading-relaxed text-[#b7c6c2]">
            Anonymous by default — browse, react and vote without an account.
            Sign in only if you want a private participation record.
          </p>
        </div>

        {COLUMNS.map((column) => (
          <div key={column.heading}>
            <h2 className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#b7c6c2]">
              {column.heading}
            </h2>
            <ul className="mt-4 space-y-2.5">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm font-medium text-white/80 underline-offset-4 hover:text-[#ffe17c] hover:underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Container>

      <div className="border-t border-[#2f3832]">
        <Container className="flex flex-col gap-2 py-5 text-xs text-[#b7c6c2] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {publicEnv.collegeName}. Presented in association with NISHIV
            and NISHIV Charitable Trust.
          </p>
          <p className="font-extrabold uppercase tracking-[0.14em]">
            Site by NISHIV M · No login needed to join in
          </p>
        </Container>
      </div>
    </footer>
  );
}
