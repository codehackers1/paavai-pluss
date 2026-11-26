import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  descriptionClassName,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  descriptionClassName?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex flex-col gap-4 border-b-2 border-black pb-6 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="max-w-3xl">
        {eyebrow ? <p className="type-eyebrow mb-2">{eyebrow}</p> : null}
        <h1 className="type-title">{title}</h1>
        {description ? (
          <p
            className={cn(
              "mt-2 text-[0.9375rem] leading-relaxed text-ink-muted",
              descriptionClassName,
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
