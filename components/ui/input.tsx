import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export const inputClasses =
  "w-full rounded-xl border-2 border-black bg-white px-3.5 py-2.5 text-sm font-medium text-black placeholder:text-black/40 transition-shadow focus:shadow-[4px_4px_0_0_#000] focus:outline-none disabled:opacity-60 aria-[invalid=true]:border-[#b91c1c] aria-[invalid=true]:shadow-[4px_4px_0_0_#b91c1c]";

export const Input = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(function Input({ className, ...props }, ref) {
  return <input ref={ref} className={cn(inputClasses, className)} {...props} />;
});
