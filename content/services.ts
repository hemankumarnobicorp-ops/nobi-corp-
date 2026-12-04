/**
 * Single source of truth for Nobi's five verticals.
 * Every service name below comes from Nobi's own site; do not add or invent services.
 */

export type ServiceSlug =
  | "business-development"
  | "branding-solutions"
  | "digital-marketing"
  | "event-management"
  | "interior-design-fabrication";

export type ChapterKey = "bizdev" | "branding" | "digital" | "events" | "interiors";

export interface ServiceItem {
  name: string;
  /** One-line, fact-safe description used on the service route. */
  note: string;
}

export interface Vertical {
  slug: ServiceSlug;
  chapter: ChapterKey;
  number: string; // "01"
  name: string;
  short: string; // nav label
  headline: string;
  intro: string;
  services: ServiceItem[];
  metaDescription: string;
}

export const verticals: Vertical[] = [
  {
    slug: "business-development",
    chapter: "bizdev",
    number: "01",
    name: "Business Development",
    short: "Business",
    headline: "Taking your business closer to the customer",
    intro:
      "Comprehensive, end-to-end growth solutions: from business strategy consulting and market-entry support to building distribution networks, forging industry collaborations, and driving projects from conception through execution.",
    services: [
      { name: "Strategic Business Advisory", note: "Business strategy consulting that sets direction before you spend." },
      { name: "Opening New Sales Channels", note: "Market-entry support and new routes to your customer." },
      { name: "Development of Trade Partners", note: "Building distribution networks and industry collaborations." },
      { name: "Project Development & Implementation", note: "Driving projects from conception through execution." },
      {
        name: "Development of Vendor & Resources Management Systems",
        note: "Systems that keep vendors and resources organised as you grow.",
      },
    ],
    metaDescription:
      "Business development by Nobi Corporation: strategic advisory, new sales channels, trade partners, project implementation and vendor management systems.",
  },
  {
    slug: "branding-solutions",
    chapter: "branding",
    number: "02",
    name: "Branding Solutions",
    short: "Branding",
    headline: "Identities that last",
    intro:
      "Powerful, consistent brand identities that connect with audiences and create long-term value.",
    services: [
      { name: "Brand Building", note: "A brand built to be recognised and remembered." },
      { name: "Development of Branding Strategies", note: "A clear strategy behind every brand decision." },
      { name: "Corporate Branding", note: "A consistent corporate identity across every touchpoint." },
      { name: "HealthCare / IT Branding", note: "Branding for healthcare and IT businesses." },
      { name: "Promotional Strategies", note: "Promotion planned around your goals." },
      { name: "Advertising & Media Planning Service", note: "Advertising and media planned to reach the right audience." },
      { name: "Film Production", note: "Films that tell your brand's story." },
    ],
    metaDescription:
      "Branding solutions by Nobi Corporation: brand building, branding strategy, corporate and healthcare/IT branding, promotion, media planning and film production.",
  },
  {
    slug: "digital-marketing",
    chapter: "digital",
    number: "03",
    name: "Digital Marketing",
    short: "Digital",
    headline: "Measurable results, meaningful connections",
    intro:
      "Integrated services that combine creativity, strategy and data-driven insight for measurable results, from online visibility to meaningful customer connections.",
    services: [
      { name: "Social Media Ideation", note: "Ideas built for the feed." },
      { name: "Social Media Content Development", note: "Content developed and produced for your channels." },
      { name: "Website Designing & Development", note: "Websites designed and built to perform." },
      { name: "SEO Implementation", note: "Search visibility, implemented." },
      { name: "Sales Promotion Strategies & Implementation", note: "Sales promotions planned and executed." },
      { name: "Direct Marketing", note: "Reaching the right customer directly." },
    ],
    metaDescription:
      "Digital marketing by Nobi Corporation: social media ideation and content, website design and development, SEO, sales promotion and direct marketing.",
  },
  {
    slug: "event-management",
    chapter: "events",
    number: "04",
    name: "Event Management",
    short: "Events",
    headline: "Lasting impressions",
    intro:
      "Events designed to meet your goals and leave lasting impressions, managed from concept to completion with precision.",
    services: [
      {
        name: "Organizing Dealer Meets, Conferences for Professionals & Off-site Meets",
        note: "Dealer meets, professional conferences and off-site meets, organised end to end.",
      },
      { name: "Exhibitions: Design & Interiors", note: "Exhibition stands designed and built." },
    ],
    metaDescription:
      "Event management by Nobi Corporation: dealer meets, professional conferences, off-site meets and exhibition design and interiors.",
  },
  {
    slug: "interior-design-fabrication",
    chapter: "interiors",
    number: "05",
    name: "Interior Design & Fabrication",
    short: "Interiors",
    headline: "From blueprint to reality",
    intro:
      "A dedicated team creating functional, aesthetic and innovative spaces that reflect your brand identity while staying practical and comfortable.",
    services: [
      { name: "Factory Design & Implementation", note: "Factories designed and implemented." },
      { name: "Storage & Warehousing Designing", note: "Storage and warehousing, designed." },
      {
        name: "Office & MD Office / Showroom & Retail Outlet Design & Implementation",
        note: "Offices, MD offices, showrooms and retail outlets, designed and implemented.",
      },
      { name: "Guest House Design & Fabrication", note: "Guest houses designed and fabricated." },
      { name: "Furniture & Fixtures Design & Implementation", note: "Furniture and fixtures, designed and implemented." },
      { name: "Landscaping Design & Implementation", note: "Landscapes designed and implemented." },
    ],
    metaDescription:
      "Interior design and fabrication by Nobi Corporation: factories, warehousing, offices, showrooms, guest houses, furniture and landscaping.",
  },
];

export const verticalBySlug = (slug: string) => verticals.find((v) => v.slug === slug);
export const verticalByChapter = (c: ChapterKey) => verticals.find((v) => v.chapter === c)!;

/** Sheets for the Interior chapter's drawing set (concept spaces, not client work). */
export const interiorSheets = [
  { code: "A-01", name: "Factory" },
  { code: "A-02", name: "Warehouse" },
  { code: "A-03", name: "MD Office" },
  { code: "A-04", name: "Showroom" },
  { code: "A-05", name: "Guest House" },
  { code: "A-06", name: "Landscape" },
] as const;
