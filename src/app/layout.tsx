// "use client"
import type { Metadata } from "next";
import "@/assets/styles/tailwind.css";
import Accessify from "@/components/Accessify";

export const metadata: Metadata = {
    title: "Abdullah Al Fahad",
    description: "Senior Software Engineer building AI products on web and mobile.",
};

export default function RootLayout({children,}: Readonly<{ children: React.ReactNode; }>) {
    return (
        // The home page, /editorial and /pro set their theme class on <html> before React loads.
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
