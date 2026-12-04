# Content needed from Nobi

The site invents nothing. These slots are built but hidden (or marked) until real content arrives.

| Slot | Where | Placeholder in code | Notes |
|---|---|---|---|
| Client logos | 360° section | `{{CLIENT_LOGO_1}}` … `{{CLIENT_LOGO_8}}` | Only with written permission from each client. |
| Stats | 360° section | `{{STAT: projects delivered}}`, `{{STAT: years in business}}`, `{{STAT: cities served}}` | Real, checkable numbers only. |
| Testimonials | About | `{{TESTIMONIAL_1}}` | Name, role, company, and approval to publish. |
| Team | About | `{{TEAM_MEMBER_1}}` | Photos, names, roles. |
| History / founding year | About | `{{FOUNDED_YEAR}}` | |
| Project photography | Each service route | `{{PROJECT_PHOTO_*}}` | Real interiors, events, brand work. Generated concept art must never stand in for these. |
| Showreel | Branding / Film Production | `{{SHOWREEL_URL}}` | MP4/WebM, 1080p, ≤ 60s. |
| Font licence | Global | — | The build uses free Google fonts (Archivo Expanded, Inter Tight, JetBrains Mono, Sansation). Decide whether to license PP Neue Machina / ABC Monument Grotesk. |
| Resend sender domain | Contact form | `CONTACT_FROM` env var | Verify `nobicorporation.com` in Resend so mail is sent from it. |
| Analytics choice | Consent banner | `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | GA4 or Plausible; loads only after consent. |
| Privacy policy text | `/privacy` | Draft provided | Needs legal review for India (DPDP Act) and the USA. |
