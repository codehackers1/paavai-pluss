import { cn } from "@/lib/utils";

export function Panel({
  eyebrow,
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  eyebrow?: string;
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border-2 border-black bg-white neo-shadow-sm",
        className,
      )}
    >
      {title || eyebrow || action ? (
        <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-black px-5 py-4">
          <div>
            {eyebrow ? <p className="type-eyebrow mb-1">{eyebrow}</p> : null}
            {title ? <h2 className="type-title">{title}</h2> : null}
            {description ? (
              <p className="mt-1 max-w-prose text-sm text-ink-muted">{description}</p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </header>
      ) : null}
      <div className={cn("px-5 py-5", bodyClassName)}>{children}</div>
    </section>
  );
}
