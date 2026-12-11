import type { Metadata, Viewport } from "next";

import Editorial from "@/components/editorial/Editorial";

// Preview of the redesigned home page. Kept out of search results until it
// replaces "/" (then src/app/page.tsx renders <Editorial /> instead).
export const metadata: Metadata = {
    title: "Abdullah Al Fahad · Senior Software Engineer, AI Products",
    description: "Senior Software Engineer building AI products on web and mobile.",
    robots: { index: false, follow: false },
};

// Browser chrome color on phones, following the system theme.
export const viewport: Viewport = {
    themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#FAFAF8" },
        { media: "(prefers-color-scheme: dark)", color: "#0B0B0C" },
    ],
};

export default function EditorialPreview() {
    return <Editorial />;
}
