import Link from "next/link";
import type { Metadata } from "next";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Terms of Use" };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Link href="/" className="text-sm text-primary hover:underline">
        ← Back to home
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Terms of Use</h1>

      <Alert variant="warning" className="mt-6">
        <AlertTitle>Placeholder — to be reviewed by a legal professional</AlertTitle>
        <AlertDescription>
          This document is a working draft. It must be reviewed and approved by a qualified legal
          professional before launch.
        </AlertDescription>
      </Alert>

      <article className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">1. Licence</h2>
          <p>
            The Application is licensed to the subscribing school for its internal educational use.
            The licence is perpetual:{" "}
            <strong className="text-foreground">no renewal, no expiry, no activation server</strong>
            . Suspension of service is used only for misuse or by mutual agreement.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">2. Accounts</h2>
          <p>
            Schools are responsible for the accounts created under their administration, for keeping
            passwords confidential, and for keeping staff records accurate. Accounts created by an
            administrator must have their password changed on first login. Administrators may be
            required to enable two-factor authentication.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">3. Acceptable use</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Do not attempt to access another school’s data or probe the service.</li>
            <li>Do not misuse the verification page (automated guessing is blocked).</li>
            <li>Do not upload unlawful, infringing or harmful content.</li>
            <li>Do not reverse-engineer the service except where permitted by law.</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">4. Data responsibility</h2>
          <p>
            Each school is the controller of its students’ personal data and must ensure it has a
            lawful basis to enter it. The Developer processes data only to provide the service, as
            described in the Privacy Policy (Ghana Data Protection Act, 2012, Act 843).
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">5. Accuracy of results</h2>
          <p>
            The Application computes totals, grades, aggregates, positions and report cards from the
            scores entered by school staff using configurable grading rules. Schools remain
            responsible for verifying entered scores before approval and printing. Predictive
            analytics are estimates only, clearly labelled, and must not be treated as official
            results.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">
            6. Availability &amp; support
          </h2>
          <p>
            The service is provided on a best-effort basis with offline score-entry support. Support
            is available via the phone/WhatsApp contact on the About page. Planned maintenance is
            announced in-app.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">7. Limitation of liability</h2>
          <p>
            To the maximum extent permitted by law, the Developer is not liable for indirect or
            consequential losses arising from misuse of the service, unauthorised access due to
            shared credentials, or errors in source data entered by the school.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">8. Changes</h2>
          <p>
            Schools will be notified in-app of material changes to these terms. Continued use after
            the effective date constitutes acceptance.
          </p>
        </section>
      </article>
    </div>
  );
}
