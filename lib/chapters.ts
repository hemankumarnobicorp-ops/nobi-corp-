import type { ChapterKey } from "@/content/services";

export type ChapterId =
  | "hero"
  | "manifesto"
  | ChapterKey
  | "orbit"
  | "offices"
  | "contact";

/** Order of the home page. The Director's drive parameter V = index + local progress. */
export const CHAPTERS: ChapterId[] = [
  "hero",
  "manifesto",
  "bizdev",
  "branding",
  "digital",
  "events",
  "interiors",
  "orbit",
  "offices",
  "contact",
];

export const chapterIndex = (id: ChapterId) => CHAPTERS.indexOf(id);

export const CHAPTER_LABEL: Record<ChapterId, string> = {
  hero: "Intro",
  manifesto: "Manifesto",
  bizdev: "Business Development",
  branding: "Branding Solutions",
  digital: "Digital Marketing",
  events: "Event Management",
  interiors: "Interior Design & Fabrication",
  orbit: "360°",
  offices: "Offices",
  contact: "Contact",
};
