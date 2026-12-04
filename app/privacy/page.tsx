import type { Metadata } from "next";
import { contactEmail } from "@/content/offices";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Nobi Corporation handles information submitted through this website.",
  alternates: { canonical: "/privacy" },
};

/** Draft for legal review (see CONTENT-NEEDED.md). */
export default function Privacy() {
  return (
    <main id="main" tabIndex={-1} className="page">
      <div className="page__card prose">
        <p className="mono">Draft · pending legal review</p>
        <h1 className="h-page" style={{ fontSize: "clamp(2.2rem, 5vw, 4.4rem)" }}>
          Privacy
        </h1>
        <h2>What we collect</h2>
        <p>
          When you send the contact form we receive your name, company, email, phone number (if given), location, the
          services you selected and your message. We use this only to reply to your enquiry.
        </p>
        <h2>Storage on your device</h2>
        <p>
          The site stores a few preferences in your browser: your cookie choice, Lite mode, and nothing else by default.
          Analytics run only if you choose &ldquo;Allow analytics&rdquo;.
        </p>
        <h2>Sound</h2>
        <p>Audio never plays unless you turn it on.</p>
        <h2>Sharing</h2>
        <p>
          We don&apos;t sell your information. Form submissions are delivered by email through our email provider.
        </p>
        <h2>Contact</h2>
        <p>
          To ask about or delete your information, write to <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
        </p>
      </div>
    </main>
  );
}
