import type { Metadata } from "next";
import { copy } from "@/content/copy";
import { offices, contactEmail, telHref } from "@/content/offices";
import Park from "@/components/Park";
import ContactForm from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description: "Request a service from Nobi Corporation. Offices in Chennai, India and Orlando, USA.",
  alternates: { canonical: "/contact" },
};

export default function Contact() {
  return (
    <main id="main" tabIndex={-1} className="page">
      <Park at="contact" t={0.6} />
      <div className="page__body" style={{ alignItems: "start" }}>
        <header>
          <p className="tag mono" data-reveal>
            {copy.contact.eyebrow}
          </p>
          <h1 className="h-page" data-split style={{ fontSize: "clamp(2.4rem, 5.2vw, 5.6rem)" }}>
            {copy.contact.title}
          </h1>
          <p className="lede" style={{ marginTop: 24 }} data-reveal>
            Write to{" "}
            <a className="u-line" href={`mailto:${contactEmail}`}>
              {contactEmail}
            </a>{" "}
            or call either office.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginTop: 30 }} data-reveal>
            {offices.map((o) => (
              <div key={o.id}>
                <p className="mono" style={{ margin: 0 }}>
                  {o.city}
                </p>
                <address style={{ fontStyle: "normal", fontSize: 15 }}>{o.lines.join(", ")}</address>
                {o.phones.map((p) => (
                  <a key={p} className="u-line" href={telHref(p)} style={{ display: "inline-block", marginTop: 6, fontSize: 15 }}>
                    {p}
                  </a>
                ))}
              </div>
            ))}
          </div>
        </header>
        <ContactForm id="page-contact" />
      </div>
    </main>
  );
}
