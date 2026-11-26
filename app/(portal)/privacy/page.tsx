import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <Container size="narrow" className="py-16 sm:py-24">
      <p className="type-eyebrow">Privacy notice</p>
      <h1 className="type-display mt-4">How Paavai+ handles your data.</h1>
      <div className="prose-editorial mt-8 space-y-4 rounded-2xl border-2 border-black bg-white p-6 text-ink-soft neo-shadow-sm sm:p-8">
        <p>
          This notice describes the data the platform collects and why. It is a
          starting template: the college must review it against applicable
          Indian data-protection requirements and institutional policy before
          public launch.
        </p>
        <h2 className="type-title mt-10 text-ink">The short version</h2>
        <p>
          Browsing, reacting to events and voting require no account and no
          personal information. The platform never asks for your name, email,
          roll number or department. There is no roster of students anywhere in
          the product.
        </p>
        <h2 className="type-title mt-10 text-ink">What we store</h2>
        <p>
          Your browser receives a random, private token in a cookie (
          <code>paavai_anon</code>). The platform stores only a one-way hash of
          that token — never the token itself and nothing that identifies a
          person. That hash is used to scope reactions (&ldquo;Interested&rdquo;
          / &ldquo;Not interested&rdquo;) and to limit voting to one ballot per
          poll per device. Event reactions themselves record only the hash, the
          event, and the direction.
        </p>
        <h2 className="type-title mt-10 text-ink">Voting privacy</h2>
        <p>
          When you vote, the platform issues a one-use, poll-scoped credential
          to your device and stores its hash to prevent duplicate ballots. The
          ballot itself (your choices) is stored with no link to any device or
          person. Results are aggregate counts only — the platform cannot show
          how any individual voted, and it never has your identity in the first
          place.
        </p>
        <h2 className="type-title mt-10 text-ink">Honest limitations</h2>
        <p>
          &ldquo;One vote per device&rdquo; is best-effort: clearing cookies,
          private browsing, or a shared computer can circumvent it. Operators
          with direct database access can see token hashes and vote timestamps
          (though never what was voted, and never identities). This trade-off is
          the cost of collecting zero personal data.
        </p>
        <h2 className="type-title mt-10 text-ink">Your requests</h2>
        <p>
          Because the platform holds no identity, there is little to request
          access to or delete. Clearing the <code>paavai_anon</code> cookie (or
          browsing privately) resets your anonymous identity. For anything else,
          contact the campus administrator
          {publicEnv.supportEmail ? ` at ${publicEnv.supportEmail}` : ""}.
        </p>
      </div>
    </Container>
  );
}