import type { Metadata } from "next";
import { copy } from "@/content/copy";
import { verticals } from "@/content/services";
import { offices, telHref } from "@/content/offices";
import Park from "@/components/Park";
import TransitionLink from "@/components/TransitionLink";
import { OfficeTime } from "@/components/widgets";

export const metadata: Metadata = {
  title: "About",
  description:
    "Nobi Corporation is a 360° business solutions company with offices in Chennai, India and Orlando, USA. A coming together of dedication, expertise & passion.",
  alternates: { canonical: "/about" },
};

export default function About() {
  return (
    <main id="main" tabIndex={-1} className="page">
      <Park at="offices" t={0.5} />
      <header className="page__hero">
        <p className="tag mono" data-reveal>
          {copy.about.eyebrow}
        </p>
        <h1 className="h-page" data-split>
          {copy.about.title}
        </h1>
        <p className="lede" data-reveal data-delay="0.2">
          {copy.about.body}
        </p>
      </header>
      <div className="page__body">
        <section className="page__card" data-reveal aria-labelledby="approach">
          <h2 id="approach" className="mono" style={{ marginTop: 0 }}>
            How we work
          </h2>
          <p className="lede">
            A team of experts providing business solutions for exposure and rapid growth. We offer 360° total branding
            solutions that leave no part of a brand&apos;s story untold, and we work closely with your sales team to develop
            strategies that take your business closer to the customer.
          </p>
          <ol className="svc-list" style={{ marginTop: 20 }}>
            {verticals.map((v) => (
              <li key={v.slug}>
                <div>
                  <h3>
                    <TransitionLink className="u-line" href={`/services/${v.slug}`}>
                      {v.name}
                    </TransitionLink>
                  </h3>
                  <p>{v.headline}.</p>
                </div>
              </li>
            ))}
          </ol>
          {/* Team, history and testimonials stay hidden until Nobi supplies them (CONTENT-NEEDED.md) */}
          <div className="placeholder-slot" hidden data-slot="{{TEAM_MEMBER_1}} {{FOUNDED_YEAR}} {{TESTIMONIAL_1}}" />
        </section>
        <section className="page__card" data-reveal data-delay="0.1" aria-labelledby="offices" style={{ alignSelf: "start" }}>
          <h2 id="offices" className="mono" style={{ marginTop: 0 }}>
            Two offices, round the clock
          </h2>
          {offices.map((o) => (
            <div key={o.id} style={{ padding: "16px 0", borderBottom: "1px solid var(--rule)" }}>
              <p className="mono" style={{ margin: 0 }}>
                {o.country} · <OfficeTime tz={o.timeZone} />
              </p>
              <h3 style={{ margin: "6px 0" }}>{o.city}</h3>
              <address style={{ fontStyle: "normal" }}>{o.lines.join(", ")}</address>
              {o.phones.map((p) => (
                <a key={p} className="u-line" href={telHref(p)} style={{ marginRight: 14 }}>
                  {p}
                </a>
              ))}
            </div>
          ))}
          <p style={{ marginTop: 22 }}>
            <TransitionLink className="btn-line" href="/contact">
              Request our service
            </TransitionLink>
          </p>
        </section>
      </div>
    </main>
  );
}
