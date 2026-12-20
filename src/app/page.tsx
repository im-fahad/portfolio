import type { Viewport } from "next";

import Landing from "@/components/Landing";

// Browser chrome color on phones: the page's default dark background.
export const viewport: Viewport = {
    themeColor: "#0C0C0C",
};

export default function Home() {
    return <Landing />;
}
