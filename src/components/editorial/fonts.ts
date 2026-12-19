// The portfolio's one type family, self-hosted and preloaded by next/font:
// Inter for text, and Inter Tight, the same design spaced for large sizes, for
// headings and figures. Inter is also the résumé PDF's font, so the site and
// the PDF read as one brand. Shared by /editorial and /pro; apply both
// variables on the page's root, with `font-ed` for text and `font-display`
// for headings (tailwind.config.ts).
import { Inter, Inter_Tight } from "next/font/google";

export const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
export const display = Inter_Tight({ subsets: ["latin"], variable: "--font-display", display: "swap" });
