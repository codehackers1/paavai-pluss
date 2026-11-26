import { eventCategoryValues } from "@/lib/validation/event";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

/**
 * Server-rendered filter form (works without JavaScript). Submits as GET so
 * filters are shareable, bookmarkable URLs.
 */
export function EventFilters({
  action,
  q,
  category,
}: {
  action: string;
  q?: string;
  category?: string;
}) {
  return (
    <form
      method="get"
      action={action}
      className="grid gap-4 rounded-2xl border-2 border-black bg-[#b7c6c2] p-5 neo-shadow-sm sm:grid-cols-[1fr_12rem_auto]"
      role="search"
    >
      <Field label="Search" htmlFor="event-q">
        <Input
          id="event-q"
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search events by title or location"
        />
      </Field>
      <Field label="Category" htmlFor="event-category">
        <Select id="event-category" name="category" defaultValue={category ?? ""}>
          <option value="">All categories</option>
          {eventCategoryValues.map((value) => (
            <option key={value} value={value}>
              {value.charAt(0) + value.slice(1).toLowerCase()}
            </option>
          ))}
        </Select>
      </Field>
      <div className="flex items-end">
        <Button type="submit" variant="secondary" className="w-full sm:w-auto">
          Apply filters
        </Button>
      </div>
    </form>
  );
}
