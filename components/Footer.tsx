import { verticals } from "@/content/services";
import { offices, contactEmail, socials, telHref } from "@/content/offices";
import TransitionLink from "./TransitionLink";
import FooterWordmark from "./FooterWordmark";
import FooterActions from "./FooterActions";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer" id="footer">
      <FooterWordmark />
      <div className="footer__grid">
        <div>
          <h2 className="mono">Write to us</h2>
          <a className="u-line" href={`mailto:${contactEmail}`} style={{ fontSize: 18 }}>
            {contactEmail}
          </a>
          <ul style={{ marginTop: 18 }}>
            {socials.map((s) => (
              <li key={s.label}>
                <a className="u-line" href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mono">Business</h2>
          <ul>
            {verticals.map((v) => (
              <li key={v.slug}>
                <TransitionLink className="u-line" href={`/services/${v.slug}`}>
                  {v.name}
                </TransitionLink>
              </li>
            ))}
          </ul>
        </div>
        {offices.map((o) => (
          <div key={o.id}>
            <h2 className="mono">{o.city}</h2>
            <address>
              {o.lines.map((l) => (
                <span key={l}>
                  {l}
                  <br />
                </span>
              ))}
            </address>
            <ul style={{ marginTop: 10 }}>
              {o.phones.map((p) => (
                <li key={p}>
                  <a className="u-line" href={telHref(p)}>
                    {p}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="footer__base">
        <p className="mono" style={{ margin: 0 }}>
          © {year} Nobi Corporation ·{" "}
          <TransitionLink className="u-line" href="/privacy">
            Privacy
          </TransitionLink>
        </p>
        <FooterActions />
      </div>
    </footer>
  );
}
