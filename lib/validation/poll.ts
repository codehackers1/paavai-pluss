import { z } from "zod";
import {
  checkboxBoolean,
  localDateTimeString,
  optionalInt,
  optionalTrimmedString,
  trimmedString,
} from "@/lib/validation/helpers";

export const pollStatusValues = [
  "DRAFT",
  "SCHEDULED",
  "OPEN",
  "CLOSED",
  "ARCHIVED",
] as const;

export const pollResultsVisibilityValues = [
  "ALWAYS",
  "AFTER_VOTE",
  "HIDDEN_UNTIL_CLOSE",
  "ADMINS_ONLY",
] as const;

export const pollStatusSchema = z.enum(pollStatusValues);
export const pollResultsVisibilitySchema = z.enum(pollResultsVisibilityValues);

export const pollOptionSchema = z.object({
  id: z.uuid().optional(),
  label: trimmedString(1, 160, "Option label"),
  description: optionalTrimmedString(280),
});

export const pollFormSchema = z
  .object({
    title: trimmedString(3, 160, "Title"),
    description: trimmedString(10, 8000, "Description"),
    opensAt: localDateTimeString,
    closesAt: localDateTimeString,
    allowMultiple: checkboxBoolean,
    maxSelections: optionalInt(1, 50),
    resultsVisibility: pollResultsVisibilitySchema,
    options: z
      .array(pollOptionSchema)
      .min(2, "A poll needs at least two options.")
      .max(20, "A poll can have at most 20 options."),
  })
  .superRefine((data, ctx) => {
    if (data.allowMultiple) {
      const max = data.maxSelections ?? 1;
      if (max < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["maxSelections"],
          message: "A multiple-choice poll must allow at least two selections.",
        });
      }
      if (max > data.options.length) {
        ctx.addIssue({
          code: "custom",
          path: ["maxSelections"],
          message: "Selections cannot exceed the number of options.",
        });
      }
    }
  });

export type PollFormInput = z.infer<typeof pollFormSchema>;

export const ballotSubmissionSchema = z.object({
  credentialToken: z
    .string()
    .regex(/^[A-Za-z0-9_-]{43}$/, "Invalid voting credential."),
  optionIds: z
    .array(z.uuid("Invalid option reference."))
    .min(1, "Select at least one option.")
    .max(20, "Too many selections."),
});

export type BallotSubmissionInput = z.infer<typeof ballotSubmissionSchema>;

export const pollFilterSchema = z.object({
  q: optionalTrimmedString(120),
  status: pollStatusSchema.optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});

export type PollFilterInput = z.infer<typeof pollFilterSchema>;
