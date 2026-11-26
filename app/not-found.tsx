import Link from "next/link";

export default function NotFound() {
  return (
    <main
      id="main"
      className="neo-dots relative flex min-h-dvh items-center justify-center bg-[#ffe17c] px-5 py-16"
    >
      <div className="relative w-full max-w-xl text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-xl border-2 border-black bg-white px-3.5 py-2 neo-shadow-sm"
        >
          <span className="flex size-8 items-center justify-center rounded-md border-2 border-black bg-black">
            <svg
              viewBox="0 0 24 24"
              className="size-4 text-[#ffe17c]"
              fill="currentColor"
              aria-hidden
            >
              <path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5Z" />
            </svg>
          </span>
          <span className="text-lg font-extrabold tracking-tight">Paavai+</span>
        </Link>

        <p className="mt-8 inline-flex items-center rounded-full border-2 border-black bg-white px-3.5 py-1.5 text-[0.75rem] font-extrabold uppercase tracking-[0.16em] neo-shadow-sm">
          404 · Off the calendar
        </p>
        <h1 className="mt-6 text-5xl font-extrabold leading-[0.92] tracking-tighter text-black sm:text-6xl">
          This page isn&rsquo;t on the{" "}
          <span className="text-transparent [-webkit-text-stroke:2px_#000]">
            notice board
          </span>
          .
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm font-medium leading-relaxed text-black/70">
          The link may be old, or the page may have moved. The campus calendar is
          still right where you left it.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/events"
            className="inline-flex items-center gap-2 rounded-xl border-2 border-black bg-black px-6 py-3.5 text-sm font-extrabold uppercase tracking-[0.08em] text-white neo-shadow-md neo-press"
          >
            Explore events
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border-2 border-black bg-white px-6 py-3.5 text-sm font-extrabold uppercase tracking-[0.08em] text-black neo-shadow-sm neo-press"
          >
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}
