import type { Metadata, Viewport } from "next";

import Play from "@/components/play/Play";
import { themeScript } from "@/components/editorial/theme";

// A playful take on the portfolio: sail a boat between islands. Kept out of
// search results, like the other experiments; the home page is the one to share.
export const metadata: Metadata = {
    title: "Abdullah Al Fahad · Sail through my work",
    description: "Senior Software Engineer building AI products on web and mobile. Explore the portfolio by boat.",
    robots: { index: false, follow: false },
};

export const viewport: Viewport = {
    themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#BFE4EE" },
        { media: "(prefers-color-scheme: dark)", color: "#0D1A33" },
    ],
};

export default function PlayPage() {
    return (
        <>
            {/* Day or night, from the visitor's theme, before first paint. */}
            <script dangerouslySetInnerHTML={{ __html: themeScript }} />
            <Play />
        </>
    );
}
