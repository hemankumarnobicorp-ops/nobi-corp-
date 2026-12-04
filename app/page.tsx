import { copy } from "@/content/copy";
import { verticals, type Vertical } from "@/content/services";
import { offices, telHref } from "@/content/offices";
import {
  HeroCoords,
  OfficeTime,
  OrbitDegrees,
  RoundTheClock,
  ScrubText,
  ServiceRows,
  SheetRail,
  SweptList,
  ScrollExit,
} from "@/components/widgets";
import ContactForm from "@/components/ContactForm";
import TransitionLink from "@/components/TransitionLink";

function Chapter({
  id,
  chapter,
  len,
  className = "",
  side,
  label,
  children,
}: {
  id?: string;
  chapter: string;
  len: string;
  className?: string;
  side?: "left" | "right";
  label: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="chapter"
      data-chapter={chapter}
      style={{ ["--len" as string]: len }}
      aria-label={label}
    >
      <div className={`chapter__sticky ${className}`} data-side={side}>
        {children}
      </div>
    </section>
  );
}

function ServiceChapter({ v, side, len }: { v: Vertical; side: "left" | "right"; len: string }) {
  return (
    <Chapter id={v.slug} chapter={v.chapter} len={len} className="svc" side={side} label={v.name}>
      <div className="svc__panel">
        <p className="tag mono" data-reveal>
          {v.number}/05 · {v.name}
        </p>
        <h2 className="h-chapter" data-split>
          {v.headline}
        </h2>
        <p className="svc__intro" data-reveal data-delay="0.1">
          {v.intro}
        </p>
        <ServiceRows chapter={v.chapter} slug={v.slug} services={v.services} />
      </div>
    </Chapter>
  );
}

export default function Home() {
  const [biz, brand, digital, events, interiors] = verticals;
  return (
    <main id="main" tabIndex={-1}>
      {/* 01 · Hero */}
      <Chapter chapter="hero" len="230vh" label="Introduction">
        <ScrollExit>
        <div className="hero__grid">
          <div className="hero__head">
            <h1 className="display" data-split>
              {copy.hero.lines.map((l, i) => (
                <span key={l}>
                  <span data-hover-weight>{l}</span>
                  {i < copy.hero.lines.length - 1 && <br />}
                </span>
              ))}
            </h1>
            <div className="hero__sub">
              <p className="kicker" data-reveal data-delay="0.35">
                {copy.hero.kicker}
              </p>
              <p className="lede" data-reveal data-delay="0.45">
                {copy.hero.sub}
              </p>
            </div>
          </div>
          <div className="hero__foot" data-reveal data-delay="0.6">
            <HeroCoords />
            <p className="scroll-cue mono" style={{ margin: 0 }}>
              <i aria-hidden="true" /> Scroll
            </p>
          </div>
        </div>
        </ScrollExit>
      </Chapter>

      {/* 02 · Manifesto */}
      <Chapter chapter="manifesto" len="260vh" label="Manifesto">
        <div className="manifesto__inner">
          <p className="tag mono" data-reveal>
            {copy.manifesto.eyebrow}
          </p>
          <ScrubText as="h2" className="manifesto__title" text={copy.manifesto.title} />
          <p className="lede manifesto__body" data-reveal>
            {copy.manifesto.body}
          </p>
        </div>
      </Chapter>

      <ServiceChapter v={biz} side="left" len="340vh" />
      <ServiceChapter v={brand} side="right" len="360vh" />
      <ServiceChapter v={digital} side="left" len="320vh" />

      {/* 04/05 · Events: the night chapter */}
      <Chapter id={events.slug} chapter="events" len="330vh" className="svc" side="left" label={events.name}>
        <div className="svc__panel" style={{ maxWidth: 720 }}>
          <p className="tag mono" data-reveal>
            {events.number}/05 · {events.name}
          </p>
          <h2 className="h-chapter" data-split>
            {events.headline}
          </h2>
          <p className="svc__intro" data-reveal data-delay="0.1">
            {events.intro}
          </p>
          <SweptList chapter={events.chapter} slug={events.slug} services={events.services} />
          <p className="mono" style={{ marginTop: 18 }} data-reveal data-delay="0.4">
            Your cursor is the follow spot · Hold to start the show
          </p>
        </div>
      </Chapter>

      {/* 05/05 · Interiors: blueprint to reality */}
      <Chapter id={interiors.slug} chapter="interiors" len="560vh" className="interiors" label={interiors.name}>
        <div className="interiors__head">
          <p className="tag mono" data-reveal>
            {interiors.number}/05 · {interiors.name}
          </p>
          <h2 className="h-chapter" data-split>
            {interiors.headline}
          </h2>
        </div>
        <p className="wipe-hint mono" data-reveal data-delay="0.3">
          Drag the line · Hover to look through
          <br />
          Concept spaces, not client projects
        </p>
        <div className="interiors__services" data-cursor="default">
          <p className="svc__intro" data-reveal style={{ marginTop: 0 }}>
            {interiors.intro}
          </p>
          <ServiceRows chapter={interiors.chapter} slug={interiors.slug} services={interiors.services} />
        </div>
        <SheetRail />
      </Chapter>

      {/* 08 · 360° */}
      <Chapter chapter="orbit" len="380vh" className="orbit" label="Everything, one partner">
        <OrbitDegrees />
        <div>
          <p className="tag mono" data-reveal>
            {copy.orbit.eyebrow}
          </p>
          <h2 className="h-chapter" data-split>
            {copy.orbit.title}
          </h2>
          <p className="lede" style={{ marginTop: 22 }} data-reveal>
            {copy.orbit.body}
          </p>
          <nav className="orbit__chips" aria-label="Disciplines" data-reveal>
            {verticals.map((v) => (
              <TransitionLink key={v.slug} className="chip-link" href={`/services/${v.slug}`}>
                {v.number} {v.short}
              </TransitionLink>
            ))}
          </nav>
          {/* Reserved for real client logos and stats: see CONTENT-NEEDED.md */}
          <div className="placeholder-slot" hidden data-slot="{{CLIENT_LOGO_1}} {{STAT: projects delivered}}" />
        </div>
      </Chapter>

      {/* 09 · About + offices */}
      <Chapter id="about" chapter="offices" len="250vh" className="offices" label="About and offices">
        <div className="offices__about">
          <p className="tag mono" data-reveal>
            {copy.about.eyebrow}
          </p>
          <ScrubText as="h2" className="manifesto__title" text={copy.about.title} />
          <p className="lede" data-reveal>
            {copy.about.body}
          </p>
        </div>
        <div className="offices__clock" data-reveal>
          <RoundTheClock />
        </div>
        {offices.map((o, i) => (
          <div key={o.id} className={`office ${i ? "office--right" : ""}`} data-reveal data-delay={0.1 * i}>
            <p className="mono">
              {o.country} · <OfficeTime tz={o.timeZone} />
            </p>
            <h3>{o.city}</h3>
            <address>
              {o.lines.map((l) => (
                <span key={l}>
                  {l}
                  <br />
                </span>
              ))}
            </address>
            <p className="office__time">
              {o.phones.map((p) => (
                <span key={p}>
                  <a className="u-line" href={telHref(p)}>
                    {p}
                  </a>
                  <br />
                </span>
              ))}
            </p>
          </div>
        ))}
      </Chapter>

      {/* Contact */}
      <Chapter id="contact" chapter="contact" len="160vh" className="contact" label="Request our service">
        <div className="contact__intro">
          <p className="tag mono" data-reveal>
            {copy.contact.eyebrow}
          </p>
          <h2 className="h-chapter" data-split>
            {copy.contact.title}
          </h2>
          <p className="lede" style={{ marginTop: 20 }} data-reveal>
            Tell us where you want to grow. Pick the disciplines you need and we&apos;ll come back to you.
          </p>
        </div>
        <ContactForm id="home-contact" />
      </Chapter>
    </main>
  );
}
