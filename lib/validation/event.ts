import { z } from "zod";
import {
  checkboxBoolean,
  localDateTimeString,
  optionalInt,
  optionalTrimmedString,
  trimmedString,
} from "@/lib/validation/helpers";

export const eventCategoryValues = [
  "ACADEMIC",
  "CULTURAL",
  "SPORTS",
  "WORKSHOP",
  "CLUB",
  "CAREER",
  "COMMUNITY",
  "OTHER",
] as const;

export const eventStatusValues = [
  "DRAFT",
  "SCHEDULED",
  "PUBLISHED",
  "CANCELLED",
  "ARCHIVED",
] as const;

export const eventCategorySchema = z.enum(eventCategoryValues);
export const eventStatusSchema = z.enum(eventStatusValues);

export const eventFormSchema = z.object({
  title: trimmedString(3, 140, "Title"),
  summary: trimmedString(10, 280, "Summary"),
  description: trimmedString(20, 12000, "Description"),
  category: eventCategorySchema,
  location: trimmedString(2, 160, "Location"),
  startsAt: localDateTimeString,
  endsAt: localDateTimeString,
  allowInterest: checkboxBoolean,
  capacity: optionalInt(1, 100000),
  imageUrl: z
    .union([z.url("Enter a valid URL."), z.literal("")])
    .optional()
    .transform((value) => (value === "" ? undefined : value)),
  scheduledFor: z
    .union([localDateTimeString, z.literal("")])
    .optional()
    .transform((value) => (value === "" ? undefined : value)),
});

export type EventFormInput = z.infer<typeof eventFormSchema>;

export const eventFilterSchema = z.object({
  q: optionalTrimmedString(120),
  category: eventCategorySchema.optional(),
  status: eventStatusSchema.optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});

export type EventFilterInput = z.infer<typeof eventFilterSchema>;
