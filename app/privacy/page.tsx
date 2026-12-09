import Link from "next/link";
import type { Metadata } from "next";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Link href="/" className="text-sm text-primary hover:underline">
        ← Back to home
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Privacy Policy</h1>

      <Alert variant="warning" className="mt-6">
        <AlertTitle>Placeholder — to be reviewed by a legal professional</AlertTitle>
        <AlertDescription>
          This document is a working draft prepared for the Ghana Data Protection Act, 2012 (Act
          843). It must be reviewed and approved by a qualified legal professional before launch.
        </AlertDescription>
      </Alert>

      <article className="prose prose-neutral mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">1. Who we are</h2>
          <p>
            E-Mock Analysis &amp; Report Card Management System (“the Application”) is operated by
            the software owner (the “Developer”). The Application is provided to schools under a
            lifetime licence with no renewal or expiry. Questions about this policy: use the contact
            details on the About page.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">2. What data we collect</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong className="text-foreground">Student data:</strong> names, student ID, gender,
              date of birth, passport photograph, guardian contact details, class placement, scores,
              grades, attendance, conduct and report cards.
            </li>
            <li>
              <strong className="text-foreground">School data:</strong> school profile, logo, head
              teacher name, signature and stamp, academic calendar, subjects, classes and staff
              accounts.
            </li>
            <li>
              <strong className="text-foreground">Staff data:</strong> full name, email address,
              role and assigned classes/subjects.
            </li>
            <li>
              <strong className="text-foreground">Technical data:</strong> session information and
              audit logs (who changed which score and when) needed for security and accountability.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">3. Why we collect it</h2>
          <p>
            To compute examination results, produce report cards and broadsheets, analyse
            performance, verify report authenticity, secure accounts, and meet schools’
            record-keeping obligations. Data is processed to deliver the service you (the school)
            have requested — lawful under Act 843 as processing necessary for a contract and
            legitimate educational purposes.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">4. Who can see it</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Staff of your school, according to their role (subject teacher, class teacher, head
              teacher).
            </li>
            <li>The software owner, only in read-only support mode when you request help.</li>
            <li>
              The public can see <em>only</em> the limited verification summary (name, class,
              school, term, aggregate, average, position) when a report QR code is scanned — never
              photos or other personal data.
            </li>
          </ul>
          <p>
            Each school’s data is isolated by database Row Level Security: one school can never read
            another school’s records.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">5. Storage &amp; retention</h2>
          <p>
            Data is stored in encrypted Supabase (PostgreSQL + Storage) infrastructure with private
            storage buckets and short-lived signed URLs for photos, signatures and stamps. Data is
            kept for as long as the school maintains an account. Schools may request a full data
            export at any time from Settings, and may request permanent deletion of individual
            students’ data (school admin) or of the whole school (via the software owner).
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">6. Your rights (Act 843)</h2>
          <p>
            Data subjects may request access to, correction of, or deletion of their personal data,
            and may object to processing. Schools act as the data controller for their students’
            records; requests should go to the school in the first instance, with the Developer
            assisting on request.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">7. Security measures</h2>
          <p>
            Role-based access control, mandatory row-level security, optional two-factor
            authentication for administrators, password strength rules, login rate limiting,
            automatic session timeout, audit logging of all sensitive actions, security headers, and
            no sharing of scores or personal data with third-party analytics.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-foreground">8. Changes &amp; contact</h2>
          <p>
            We will notify schools in-app before material changes to this policy. Contact: the
            Developer via the phone/WhatsApp number shown on the About page and the
            suspended-account screen.
          </p>
        </section>
      </article>
    </div>
  );
}
