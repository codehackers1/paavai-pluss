import type { Metadata } from "next";
import { Container } from "@/components/layout/container";

export const metadata: Metadata = { title: "Accessibility" };

export default function AccessibilityPage() {
  return (
    <Container size="narrow" className="py-16 sm:py-24">
      <p className="type-eyebrow">Accessibility</p>
      <h1 className="type-display mt-4">Designed to be usable by everyone.</h1>
      <div className="prose-editorial mt-8 space-y-4 rounded-2xl border-2 border-black bg-white p-6 text-ink-soft neo-shadow-sm sm:p-8">
        <p>
          Paavai+ aims to meet WCAG 2.2 AA. The interface uses semantic HTML,
          visible focus states, keyboard-operable controls, and sufficient colour
          contrast. Charts present data with adjacent textual values so
          information is never conveyed by colour alone.
        </p>
        <p>
          Motion is used purposefully and is fully disabled when your system
          requests reduced motion. Animation never blocks access to content.
        </p>
        <p>
          If you encounter a barrier, please report it to the campus
          administrator so it can be addressed.
        </p>
      </div>
    </Container>
  );
}