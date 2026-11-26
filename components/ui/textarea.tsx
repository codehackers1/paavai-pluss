import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { inputClasses } from "@/components/ui/input";

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, rows = 5, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(inputClasses, "min-h-24 resize-y leading-relaxed", className)}
      {...props}
    />
  );
});
