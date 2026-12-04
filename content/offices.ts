export interface Office {
  id: "chennai" | "orlando";
  city: string;
  country: string;
  lines: string[];
  postal: { street: string; locality: string; region: string; code: string; country: string };
  phones: string[];
  timeZone: string;
  lat: number;
  lon: number;
}

export const offices: Office[] = [
  {
    id: "chennai",
    city: "Chennai",
    country: "India",
    lines: ["No.10 Haddows Road", "Thousand Lights West, Nungambakkam", "Chennai 600006, India"],
    postal: {
      street: "No.10 Haddows Road, Thousand Lights West, Nungambakkam",
      locality: "Chennai",
      region: "Tamil Nadu",
      code: "600006",
      country: "IN",
    },
    phones: ["+91 98407 03111"],
    timeZone: "Asia/Kolkata",
    lat: 13.06,
    lon: 80.25,
  },
  {
    id: "orlando",
    city: "Orlando",
    country: "USA",
    lines: ["2652 Carrickton Circle", "Orlando, Florida 32824", "United States"],
    postal: {
      street: "2652 Carrickton Circle",
      locality: "Orlando",
      region: "FL",
      code: "32824",
      country: "US",
    },
    phones: ["+1 (937) 803-3828", "+1 (848) 219-3756"],
    timeZone: "America/New_York",
    lat: 28.54,
    lon: -81.38,
  },
];

export const contactEmail = "augustine@nobicorporation.com";

export const socials = [
  { label: "Instagram", href: "https://www.instagram.com/nobi_corporation/" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/nobi-corporation/" },
  { label: "Facebook", href: "https://www.facebook.com/share/1GQ8B1y2T3/" },
];

export const telHref = (p: string) => "tel:" + p.replace(/[^+\d]/g, "");

export function localTime(tz: string, d = new Date()) {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: tz }).format(d);
}
