import type { Metadata, Viewport } from "next";

import Pro from "@/components/pro/Pro";

// A second redesign of the home page, beside /editorial. Kept out of search
// results until one of them replaces "/".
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

export default function ProPreview() {
    return <Pro />;
}
