// "use client"
import type { Metadata } from "next";
import "@/assets/styles/tailwind.css";
import Accessify from "@/components/Accessify";

const title = "Abdullah Al Fahad · Senior Software Engineer, AI Products";
const description =
    "Senior Software Engineer with 8+ years shipping production web and mobile apps, now building AI products with Next.js and React Native.";

// Pages that set their own title (the résumés, /play) keep it. The share image
// is opengraph-image.png / twitter-image.png beside this file.
export const metadata: Metadata = {
    metadataBase: new URL("https://al-fahad.vercel.app"),
    title,
    description,
    openGraph: {
        type: "website",
        siteName: "Abdullah Al Fahad",
        title,
        description,
        locale: "en_US",
    },
    twitter: {
        card: "summary_large_image",
        title,
        description,
    },
};

export default function RootLayout({children,}: Readonly<{ children: React.ReactNode; }>) {
    return (
        // The home page and /play set their theme class on <html> before React loads.
        <html lang="en" suppressHydrationWarning>
        <body>
            {/* Accessify scopes its effects to #accessify-host. Without this
                wrapper it creates one and moves the page into it, out of
                React's reach, and in-app page changes then crash
                ("removeChild ... not a child"). It reuses one that exists. */}
            <div id="accessify-host">{children}</div>
            <Accessify/>
        </body>
        </html>
    );
}
