import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { verticals, verticalBySlug } from "@/content/services";
import Park from "@/components/Park";
import TransitionLink from "@/components/TransitionLink";

export function generateStaticParams() {
  return verticals.map((v) => ({ slug: v.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const v = verticalBySlug(slug);
  if (!v) return {};
  return {
    title: v.name,
    description: v.metaDescription,
    alternates: { canonical: `/services/${v.slug}` },
    openGraph: { title: `${v.name} | Nobi Corporation`, description: v.metaDescription, url: `/services/${v.slug}` },
  };
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const v = verticalBySlug(slug);
  if (!v) notFound();
  const i = verticals.indexOf(v);
  const prev = verticals[(i + verticals.length - 1) % verticals.length];
  const next = verticals[(i + 1) % verticals.length];

  return (
    <main id="main" tabIndex={-1} className="page">
      <Park at={v.chapter} />
      <header className="page__hero">
        <p className="tag mono" data-reveal>
          {v.number}/05 · Business solutions
        </p>
        <h1 className="h-page" data-split>
          {v.name}
        </h1>
        <p className="lede" data-reveal data-delay="0.2">
          <strong>{v.headline}.</strong> {v.intro}
        </p>
      </header>

      <div className="page__body">
        <section className="page__card" aria-labelledby="what-we-do" data-reveal>
          <h2 id="what-we-do" className="mono" style={{ marginTop: 0 }}>
            What we do
          </h2>
          <ol className="svc-list">
            {v.services.map((s, k) => (
              <li key={s.name} id={`s-${k + 1}`}>
                <div>
                  <h3>{s.name}</h3>
                  <p>{s.note}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <aside className="page__card" aria-label="Start a project" data-reveal data-delay="0.1" style={{ alignSelf: "start" }}>
          <p className="mono" style={{ marginTop: 0 }}>
            One partner
          </p>
          <p className="lede">
            {v.name} works hand in hand with the rest of Nobi: business development, branding, digital marketing, events and
            interiors, so no part of your brand&apos;s story is left untold.
          </p>
          <p style={{ marginTop: 24, display: "flex", gap: 10, flexWrap: "wrap" }}>
            <TransitionLink className="btn-line" href="/contact">
              Request our service
            </TransitionLink>
            <TransitionLink className="btn-line btn-line--ghost" href={`/#${v.slug}`}>
              See it in the experience
            </TransitionLink>
          </p>
          <div className="placeholder-slot" hidden data-slot="{{PROJECT_PHOTO_1}}" />
        </aside>
      </div>

      <nav className="page__nav" aria-label="Other disciplines">
        <TransitionLink className="u-line" href={`/services/${prev.slug}`}>
          ← {prev.number} {prev.name}
        </TransitionLink>
        <TransitionLink className="u-line" href={`/services/${next.slug}`}>
          {next.number} {next.name} →
        </TransitionLink>
      </nav>
    </main>
  );
}
