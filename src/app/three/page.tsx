// /three: the homepage with a three.js particle field behind it, as a prototype.
// The field replaces the cursor spotlight, so the page keeps a single cursor effect.
// Promoting it means rendering the same <Landing> props from app/page.tsx.

import type { Metadata } from "next";
import Landing from "@/components/Landing";
import ParticleBackground from "@/components/ParticleBackground";

export const metadata: Metadata = {
    title: "Abdullah Al Fahad",
    description: "Senior Software Engineer building AI products on web and mobile.",
    // A prototype: keep it out of search results so it never competes with the homepage.
    robots: { index: false, follow: false },
};

// The field is an idea through About, a circuit from Experience, and a gear at Open Source.
const morphAt = ["experience", "opensource"];

export default function ThreePage() {
    return (
        <Landing
            forceDark
            spotlight={false}
            background={<ParticleBackground morphAt={morphAt} anchorId="intro" />}
        />
    );
}
