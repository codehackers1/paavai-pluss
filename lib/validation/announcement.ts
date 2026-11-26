import { z } from "zod";
import {
  localDateTimeString,
  optionalTrimmedString,
  trimmedString,
} from "@/lib/validation/helpers";

export const announcementStatusValues = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export const announcementPriorityValues = [
  "LOW",
  "NORMAL",
  "HIGH",
  "URGENT",
] as const;

export const announcementStatusSchema = z.enum(announcementStatusValues);
export const announcementPrioritySchema = z.enum(announcementPriorityValues);

export const announcementFormSchema = z.object({
  title: trimmedString(3, 160, "Title"),
  body: trimmedString(10, 20000, "Body"),
  priority: announcementPrioritySchema,
  publishedAt: z
    .union([localDateTimeString, z.literal("")])
    .optional()
    .transform((value) => (value === "" ? undefined : value)),
  expiresAt: z
    .union([localDateTimeString, z.literal("")])
    .optional()
    .transform((value) => (value === "" ? undefined : value)),
});

export type AnnouncementFormInput = z.infer<typeof announcementFormSchema>;

export const announcementFilterSchema = z.object({
  q: optionalTrimmedString(120),
  status: announcementStatusSchema.optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});

export type AnnouncementFilterInput = z.infer<typeof announcementFilterSchema>;
