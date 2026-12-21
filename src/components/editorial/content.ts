// Content for /play, plus the name and stats on the home page. Every figure matches resume v6
// (src/app/resume-v6/page.tsx), which notes where each one was checked:
//   - npm downloads are all-time totals rounded down (2,800 + 1,900 + 4,300 = 9,000)
//   - 1,200+ IDEEZA commits co-authored with Claude Code since May 2026
//   - OwnDesk 0.5.0 (Dec 2026): 333 unit tests in its README's test table plus 5
//     simulator UI tests, and all 70 of its commits co-authored with Claude Code
//   - OwnSpace 0.1.0 (Dec 2026): 54 tests; its six cleanup categories and five
//     organizer screens are the ones its README lists
//   - Accessify's profiles, languages and zero dependencies are from its playground
import type { StaticImageData } from "next/image";

import ideezaShot from "../../../public/images/ideeza.png";
import owndeskShot from "../../../public/images/owndesk.png";
import ownspaceShot from "../../../public/images/ownspace.png";
import accessifyPanel from "../../../public/images/accessify-panel.png";

export const person = {
    name: "Abdullah Al Fahad",
    title: "Senior Software Engineer, AI Products",
    location: "Dhaka, Bangladesh",
    email: "abdullahalfahad.bd@gmail.com",
    // Exported from /resume-v6 (print to PDF, A4, two pages). Re-export it
    // whenever that page changes.
    resume: "/abdullah_al_fahad_resume.pdf",
};

export const socials = [
    { label: "GitHub", url: "https://github.com/im-fahad" },
    { label: "LinkedIn", url: "https://www.linkedin.com/in/im-fahad/" },
    { label: "npm", url: "https://www.npmjs.com/~glitchlab" },
    { label: "GitLab", url: "https://gitlab.com/im-fahad" },
    { label: "Medium", url: "https://al-fahad.medium.com" },
] as const;

export type SocialLabel = (typeof socials)[number]["label"];

export const stats = [
    { value: "8+", label: "years shipping web and mobile" },
    { value: "10,000+", label: "active users on IDEEZA" },
    { value: "9,000+", label: "npm downloads of my packages" },
    { value: "1,200+", label: "commits co-authored with Claude Code" },
];

// ─── Selected work ────────────────────────────────────────────────────────────
export interface Link {
    label: string;
    url: string;
}

export interface Project {
    name: string;
    meta: string;
    title: string;
    summary: string;
    metrics: { value: string; label: string }[];
    tech: string[];
    links: Link[];
    image: StaticImageData;
    alt: string;
    // "screen": a wide screenshot inset in the frame. "panel": a narrow UI
    // panel, centered.
    frame: "screen" | "panel";
    // object-position for the screenshot inside its frame.
    focus: string;
    // Soft color wash behind the screenshot, drawn over the theme's mat color.
    tint: string;
}

export const projects: Project[] = [
    {
        name: "IDEEZA",
        meta: "IDEEZA · Senior Software Engineer · 2025\u00A0–\u00A0now",
        title: "An agentic AI platform that turns a prompt into a hardware design",
        summary:
            "IDEEZA turns product ideas into circuits, 3D models and code, and secures the IP on-chain. " +
            "I build the side people touch, on web and mobile: the prompt-to-build flow, live AI job " +
            "progress over WebSockets, the mobile AI copilot with voice input, and usage-based credit billing.",
        metrics: [
            { value: "10,000+", label: "active users" },
            { value: "6", label: "languages" },
            { value: "900+", label: "mobile tests" },
        ],
        tech: ["Next.js", "React Native", "Expo", "TypeScript", "WebSocket", "Three.js"],
        links: [{ label: "ideeza.com", url: "https://ideeza.com/" }],
        image: ideezaShot,
        frame: "screen",
        alt: "IDEEZA home page: a prompt box that generates a product, above a laptop showing a drone in the 3D viewer.",
        focus: "object-top",
        tint:
            "radial-gradient(90% 90% at 10% 0%, rgb(139 92 246 / 0.42), transparent 70%)," +
            "radial-gradient(80% 80% at 100% 100%, rgb(236 72 153 / 0.22), transparent 70%)",
    },
    {
        name: "OwnDesk",
        meta: "OwnDesk · Open source · 2026",
        title: "Private remote desktop for your own Macs, with nothing in between",
        summary:
            "Control a Mac from another Mac, an Android phone or an iPhone, with no account, no cloud and " +
            "no open ports. Sessions are end-to-end encrypted over WebRTC and set up with keys that never " +
            "leave their device. New in 0.5: pick any of a Mac's displays, drag windows from a phone, and a " +
            "key bar for the keys a phone lacks, beside a built-in SSH terminal and clipboard sync.",
        metrics: [
            { value: "3", label: "platforms: macOS, Android, iOS" },
            { value: "330+", label: "automated tests" },
            { value: "100%", label: "commits with Claude Code" },
        ],
        tech: ["Swift", "Kotlin", "TypeScript", "WebRTC", "SSH"],
        links: [
            { label: "GitHub", url: "https://github.com/im-fahad/OwnDesk" },
            { label: "Download", url: "https://github.com/im-fahad/OwnDesk/releases/latest" },
        ],
        image: owndeskShot,
        frame: "screen",
        alt: "The OwnDesk Mac app showing another Mac's desktop over a direct LAN connection at 11 ms.",
        focus: "object-left-top",
        tint:
            "radial-gradient(90% 90% at 90% 0%, rgb(251 146 60 / 0.38), transparent 70%)," +
            "radial-gradient(80% 80% at 0% 100%, rgb(59 130 246 / 0.22), transparent 70%)",
    },
    {
        name: "OwnSpace",
        meta: "OwnSpace · Open source · 2026",
        title: "A free, offline Mac cleaner and file organizer, with undo for every step",
        summary:
            "Smart Scan finds caches, logs, Xcode and package-manager leftovers, and counts only the space " +
            "you really get back. Everything goes to the Trash first, and History can put it back. It also " +
            "finds duplicates and files photos by date, by the app or phone they came from, or by the people " +
            "in them, grouping faces on the Mac with Apple's Vision. No account, no network access.",
        metrics: [
            { value: "6", label: "cleanup categories" },
            { value: "5", label: "file organizers" },
            { value: "54", label: "automated tests" },
        ],
        tech: ["Swift", "SwiftUI", "AppKit", "Vision"],
        links: [
            { label: "GitHub", url: "https://github.com/im-fahad/OwnSpace" },
            { label: "Download", url: "https://github.com/im-fahad/OwnSpace/releases/latest" },
        ],
        image: ownspaceShot,
        frame: "screen",
        alt: "OwnSpace's Smart Scan: 22.9 GB can be cleaned, split into Cleanup, Developer and Trash, with the largest items listed above a Clean button.",
        focus: "object-top",
        tint:
            "radial-gradient(90% 90% at 90% 0%, rgb(99 102 241 / 0.42), transparent 70%)," +
            "radial-gradient(80% 80% at 0% 100%, rgb(45 212 191 / 0.22), transparent 70%)",
    },
    {
        name: "Accessify",
        meta: "@glitchlab/accessify · Open source · 2026",
        title: "An accessibility widget any site can drop in, including this one",
        summary:
            "Font sizing, color modes, dyslexia aids, keyboard navigation and a built-in WCAG scanner, " +
            "with zero runtime dependencies and an MIT license. It is running on this page: open it from " +
            "the button in the bottom-right corner.",
        metrics: [
            { value: "4,300+", label: "npm downloads" },
            { value: "8", label: "accessibility profiles" },
            { value: "6", label: "languages, incl. RTL" },
        ],
        tech: ["TypeScript", "React", "WCAG"],
        links: [
            { label: "Live demo", url: "https://accessify-playground.vercel.app/" },
            { label: "npm", url: "https://www.npmjs.com/package/@glitchlab/accessify" },
            {
                label: "Article",
                url: "https://al-fahad.medium.com/accessify-a-free-open-source-accessibility-widget-for-the-modern-web-960e52d4bdae",
            },
        ],
        image: accessifyPanel,
        frame: "panel",
        alt: "The Accessify settings panel: widget size, accessibility profiles such as Seizure Safe and Dyslexia, and content adjustments.",
        focus: "object-top",
        tint:
            "radial-gradient(90% 90% at 10% 0%, rgb(20 184 166 / 0.38), transparent 70%)," +
            "radial-gradient(80% 80% at 100% 100%, rgb(132 204 22 / 0.18), transparent 70%)",
    },
];

// ─── Experience ───────────────────────────────────────────────────────────────
// A point is plain text, or text led by a project name (linked when it has a URL).
export type Point = string | { label: string; url?: string; text: string };

export interface Job {
    company: string;
    url?: string;
    role: string;
    period?: string;
    context?: string;
    points: Point[];
    tech?: string[];
}

export const jobs: Job[] = [
    {
        company: "IDEEZA",
        url: "https://ideeza.com/",
        role: "Senior Software Engineer",
        period: "2025\u00A0–\u00A0now",
        context: "Agentic AI platform for hardware design, 10,000+ active users.",
        points: [
            "Built the prompt-to-build flow on web and mobile, from idea to agentic multi-part builds to an interactive 3D viewer.",
            "Real-time AI job tracking over WebSockets: progress, queue position, cancel and refund, retry, resume after reload.",
            "Usage-based AI billing with a price quote before every generation and an admin pricing tool.",
        ],
        tech: ["Next.js", "React Native", "Expo", "TypeScript", "WebSocket", "Jest"],
    },
    {
        company: "Revo Interactive",
        url: "https://revo-interactive.com/",
        role: "Senior Software Engineer",
        period: "2024\u00A0–\u00A02025",
        context: "Client work for STEAH Inc., Japan.",
        points: [
            { label: "ENEOS Dry Ice System", text: "a secure B2B portal for ordering, inventory, real-time status and reporting." },
            "Built RBAC and session management, and automated fulfillment across logistics, ERP and monitoring APIs.",
        ],
        tech: ["Next.js", "TypeScript", "GraphQL"],
    },
    {
        company: "UMR Labs",
        url: "https://umrlabs.com/",
        role: "Senior Software Engineer",
        period: "2023\u00A0–\u00A02024",
        points: [
            { label: "Webaccess", url: "https://webaccess.ai/", text: "a WCAG/ADA accessibility plugin that drops into any site." },
            { label: "Pintoe", text: "WebRTC audio and video calls and live streaming, built from scratch." },
            { label: "Sentinel EP", text: "the Vue.js frontend, architected from scratch." },
        ],
        tech: ["Next.js", "Vue.js", "WebRTC", "WebSocket"],
    },
    {
        company: "iQuantile",
        url: "https://www.iquantile.com/",
        role: "Software Engineer",
        period: "2022\u00A0–\u00A02023",
        points: [
            { label: "Quantibly", url: "https://quantibly.com/", text: "led the Vue.js rewrite of a SaaS for 100+ non-profits, through launch." },
            "Mentored 5+ junior engineers through reviews, pairing and architecture decisions.",
        ],
        tech: ["Vue.js", "Django REST"],
    },
    {
        company: "Joules Labs",
        url: "https://www.jouleslabs.com/",
        role: "Software Developer",
        period: "2018\u00A0–\u00A02022",
        points: [
            { label: "Crowdfundly", url: "https://crowdfundly.com/", text: "a multi-tenant crowdfunding SaaS serving 10,000+ active clients." },
            "A companion WordPress plugin that took it to 1,000+ sites.",
        ],
        tech: ["Nuxt.js", "Vue.js", "Laravel"],
    },
    {
        company: "Kodeeo",
        url: "https://www.kodeeo.com/",
        role: "Web Developer",
        period: "2017\u00A0–\u00A02018",
        points: ["Client marketing and product pages on PHP/Laravel APIs."],
    },
    {
        company: "Freelance",
        role: "Selected clients",
        points: [
            // Each line leads with a verb, and none has a hyphenated word: a line
            // that breaks after "AI-" or "real-" looks careless. The work is as
            // resume-freelance describes it; Floatpic sells art printed on
            // low-reflection glass (its own meta description).
            { label: "Traders Connect", url: "https://tradersconnect.com/", text: "redesigned the copy trading dashboard, analytics and broker comparison, and connected them to live account data." },
            { label: "AI or NOT", url: "https://www.aiornot.com/", text: "launched PayPal premium subscriptions and CSV report export for an AI content detection service." },
            { label: "Floatpic", url: "https://floatpic.com/", text: "built the PayPal checkout, from cart to order confirmation, for a store that sells art printed on glass." },
        ],
    },
];

// ─── Open source ──────────────────────────────────────────────────────────────
export interface Package {
    name: string;
    text: string;
    downloads?: string;
    links: Link[];
}

export const packages: Package[] = [
    {
        name: "@glitchlab/accessify",
        text: "Accessibility widget with a built-in WCAG scanner.",
        downloads: "4,300+",
        links: [
            { label: "npm", url: "https://www.npmjs.com/package/@glitchlab/accessify" },
            { label: "Live demo", url: "https://accessify-playground.vercel.app/" },
        ],
    },
    {
        name: "@glitchlab/react-video-player",
        text: "HLS video player for React, ~17 KB gzipped: quality switching, captions, chapters, seek previews.",
        downloads: "2,800+",
        links: [
            { label: "npm", url: "https://www.npmjs.com/package/@glitchlab/react-video-player" },
            { label: "Live demo", url: "https://video-player-playgraound.vercel.app/" },
        ],
    },
    {
        name: "@glitchlab/vue-video-player",
        text: "The same player for Vue 3, with the same API.",
        downloads: "1,900+",
        links: [
            { label: "npm", url: "https://www.npmjs.com/package/@glitchlab/vue-video-player" },
            { label: "Live demo", url: "https://video-player-playgraound.vercel.app/" },
        ],
    },
];

// ─── Writing ──────────────────────────────────────────────────────────────────
export const posts = [
    {
        year: "2026",
        title: "Accessify: a free, open-source accessibility widget for the modern web",
        url: "https://al-fahad.medium.com/accessify-a-free-open-source-accessibility-widget-for-the-modern-web-960e52d4bdae",
    },
    {
        year: "2025",
        title: "I shipped a video player to npm twice",
        url: "https://al-fahad.medium.com/i-shipped-a-video-player-to-npm-twice-5bf8b580a0a0",
    },
    {
        year: "2024",
        title: "User authentication in Next.js 14 with Auth.js credentials and a REST API",
        url: "https://al-fahad.medium.com/implementing-user-authentication-in-next-js-14-using-authjs-credentials-rest-api-f77c9547938e",
    },
    {
        year: "2021",
        title: "Change a website's brand color dynamically",
        url: "https://medium.com/@al-fahad/change-website-brand-color-dynamically-6cb19071536b",
    },
];
