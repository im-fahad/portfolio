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
        <html lang="en">
        <body>
            {children}
            <Accessify/>
        </body>
        </html>
    );
}
