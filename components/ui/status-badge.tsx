import { cn } from "@/lib/utils";

export type StatusTone = "neutral" | "success" | "warning" | "danger" | "info";

const tones: Record<StatusTone, string> = {
  neutral: "border-black bg-white text-black",
  success: "border-black bg-[#b7c6c2] text-black",
  warning: "border-black bg-[#ffe17c] text-black",
  danger: "border-black bg-[#ff5f57] text-black",
  info: "border-black bg-[#171e19] text-[#ffe17c]",
};

export function StatusBadge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: StatusTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border-2 px-2.5 py-0.5 text-[0.75rem] font-extrabold uppercase tracking-[0.12em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const STATUS_TONES: Record<string, StatusTone> = {
  DRAFT: "neutral",
  SCHEDULED: "info",
  PUBLISHED: "success",
  OPEN: "success",
  CLOSED: "neutral",
  ARCHIVED: "neutral",
  CANCELLED: "danger",
  VERIFIED: "success",
  PENDING: "warning",
  REVOKED: "danger",
  SUSPENDED: "danger",
  ACTIVE: "success",
  LOW: "neutral",
  NORMAL: "info",
  HIGH: "warning",
  URGENT: "danger",
};

export function statusTone(status: string): StatusTone {
  return STATUS_TONES[status?.toUpperCase()] ?? "neutral";
}

export function StatusPill({ status }: { status: string }) {
  return <StatusBadge tone={statusTone(status)}>{status.toLowerCase()}</StatusBadge>;
}
