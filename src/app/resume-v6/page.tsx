// Resume v6: the v5 single-column, ATS-friendly layout, rewritten to lead with AI.
//
// Same layout rules as v5 so applicant-tracking systems read the PDF in order:
//   - one column, in reading order (name and contact first, education last)
//   - plain-text section headings with no letter-spacing (wide tracking makes
//     PDF text extract as "E X P E R I E N C E")
//   - no photo, no icons standing in for words, links shown as readable text
//   - content flows naturally across A4 pages instead of fixed-height sheets
//
// What changed from v5 is the content: the headline, summary, skills and the
// IDEEZA role put the AI product work and the agent-first way of working first.
// Every claim is backed by the work itself (figures checked in Dec 2026):
//   - IDEEZA web (Next.js) and mobile (React Native / Expo) commit history
//   - 1,290 commits co-authored with Claude Code since May 2026 (654 web, 636 mobile)
//   - 997 test cases in the 63 mobile test files written for the app
//   - OwnDesk: 333 unit tests and 5 simulator UI tests at 0.5.0; OwnSpace 0.1.0
//     cleans and organizes (duplicates, photos by date, source and face)
//   - Revo Interactive, UMR Labs and iQuantile match the home page's project
//     cards (src/components/Landing.tsx), CrissCrossConneX's member figures included
// Resume v4 and v5 are left unchanged.

import type { Metadata } from "next";
import localFont from "next/font/local";
import PrintButton from "./PrintButton";

// Static Inter from the official 4.1 release (SIL OFL, fonts/LICENSE.txt), in
// the weights this page uses. The site-wide Inter from Google Fonts is a
// variable font, which Chrome writes into PDFs as Type 3 glyphs with no font
// name: macOS Preview, and parsers like it, then pull the text out broken
// mid-word ("Sof tware", "Prod u c ts"). Static files embed as a normal font.
const inter = localFont({
    src: [
        { path: "./fonts/Inter-Regular.woff2", weight: "400", style: "normal" },
        { path: "./fonts/Inter-Italic.woff2", weight: "400", style: "italic" },
        { path: "./fonts/Inter-Medium.woff2", weight: "500", style: "normal" },
        { path: "./fonts/Inter-SemiBold.woff2", weight: "600", style: "normal" },
        { path: "./fonts/Inter-Bold.woff2", weight: "700", style: "normal" },
    ],
    display: "swap",
});

// Chrome uses the page title as the default file name when saving to PDF.
export const metadata: Metadata = {
    title: "Abdullah Al Fahad - Resume",
    description: "Resume of Abdullah Al Fahad, Senior Software Engineer building AI products on web and mobile.",
};

// ─── Types ────────────────────────────────────────────────────────────────────
// A bullet is plain text, or text led by a bold project label (optionally linked).
type Bullet = string | { label: string; url?: string; text: string };

interface Role {
    title: string;
    company: string;
    companyUrl?: string;
    // Use "Mon YYYY" (e.g. "Mar 2025") when known: recruiters read tenure from these.
    start: string;
    end: string;
    // One line on what the product is, shown above the bullets.
    context?: string;
    bullets: Bullet[];
    tech?: string[];
}

interface OpenSourceProject {
    name: string;
    url: string;
    demoUrl?: string;
    text: string;
}

interface FreelanceProject {
    name: string;
    url: string;
    text: string;
    tech: string[];
}

// ─── Data: header ─────────────────────────────────────────────────────────────
const person = {
    name: "Abdullah Al Fahad",
    title: "Senior Software Engineer, AI Products",
    location: "Dhaka, Bangladesh",
    phone: { label: "+880 1738-916935", href: "tel:+8801738916935" },
    email: "abdullahalfahad.bd@gmail.com",
};

const links = [
    { label: "al-fahad.vercel.app", url: "https://al-fahad.vercel.app/" },
    { label: "github.com/im-fahad", url: "https://github.com/im-fahad" },
    { label: "linkedin.com/in/im-fahad", url: "https://www.linkedin.com/in/im-fahad/" },
    { label: "npmjs.com/~glitchlab", url: "https://www.npmjs.com/~glitchlab" },
];

const summary =
    "Senior Software Engineer with 8+ years shipping production web and mobile apps, now focused on AI " +
    "products. Builds the user-facing side of an agentic AI platform with 10,000+ active users, on Next.js " +
    "and React Native: prompt-to-build flows, live AI job progress, an AI copilot, and credit billing. " +
    "Works agent-first with Claude Code and Cursor, backed by tests. Earlier: WebRTC, Web3, and WCAG " +
    "accessibility for teams in Japan, the US, and Bangladesh.";

// ─── Data: skills ─────────────────────────────────────────────────────────────
const skills: { group: string; items: string[] }[] = [
    {
        group: "AI product engineering",
        items: [
            "Agentic AI workflows", "AI copilot and chat UX", "Prompt-to-output flows",
            "Streaming and live job progress", "Multimodal generation (image, video, audio)",
            "Voice input", "AI usage metering and credit billing",
        ],
    },
    {
        group: "AI-assisted development",
        items: ["Claude Code", "Cursor", "Agentic coding workflows", "AI code review"],
    },
    {
        group: "Languages",
        items: ["TypeScript", "JavaScript", "Swift (SwiftUI, AppKit)", "Kotlin (Android)", "HTML", "CSS/SCSS"],
    },
    {
        group: "Web & mobile",
        items: ["React", "Next.js", "React Native", "Expo", "Vue.js", "Nuxt.js", "Redux", "Tailwind CSS", "shadcn/ui", "WCAG/ADA"],
    },
    {
        group: "APIs, real-time & security",
        items: ["Node.js", "Go", "GraphQL", "REST APIs", "WebSocket", "WebRTC", "RBAC", "end-to-end encryption"],
    },
    {
        group: "Web3",
        items: ["Wallet integration (WalletConnect)", "NFT marketplaces"],
    },
    {
        group: "Testing & tooling",
        items: ["Jest", "Vitest", "React Native Testing Library", "Git", "GitHub Actions", "Docker", "Sentry", "Figma"],
    },
];

// ─── Data: experience (most recent first) ─────────────────────────────────────
const experience: Role[] = [
    {
        title: "Senior Software Engineer",
        company: "IDEEZA",
        companyUrl: "https://ideeza.com/",
        start: "2025",
        end: "Present",
        context:
            "Agentic AI platform with 10,000+ active users that turns product ideas into hardware designs " +
            "(circuits, 3D models, code) and secures the IP on-chain.",
        bullets: [
            "Built the AI product-generation flow end to end on web and mobile: idea, AI concepts, agentic multi-part builds, and results in an interactive 3D viewer, in six languages.",
            "Engineered real-time AI job tracking over authenticated WebSockets: live build progress, queue position, cancel and refund, retry of failed builds, and jobs that resume after a reload.",
            "Built the mobile AI Copilot (chat thread with decision cards, design tab with KiCad drawings and the 3D model, one-tap publish to a project) and voice input for prompts.",
            "Shipped usage-based AI billing: credit packs, a server price quote before every image or video generation, plan caps on assistant messages, and an admin pricing tool with cost-plus-markup rules and versioned publishing.",
            "Took AI video and audio generation from a standalone Next.js prototype into the product, with a generation queue, HLS playback, and audio-video merging.",
            "Ships agent-first with Claude Code (1,200+ co-authored commits since May 2026); wrote 900+ mobile Jest tests.",
            "Shipped WalletConnect wallet integration and an NFT marketplace for trading blueprints with $IDZ.",
        ],
        tech: ["Next.js", "React Native", "Expo", "TypeScript", "WebSocket", "Three.js", "Tailwind CSS", "Jest", "Vitest", "Web3"],
    },
    {
        title: "Senior Software Engineer",
        company: "Revo Interactive",
        companyUrl: "https://revo-interactive.com/",
        start: "2024",
        end: "2025",
        context: "Client work for STEAH Inc. (Japan): web apps for Japanese companies on Go GraphQL APIs.",
        bullets: [
            {
                label: "ENEOS Dry Ice System",
                text: "Built B2B ordering for dry ice and CO2 (orders, container pickups, invoices, delivery slips), with role-based portals for staff, buyers, customers, suppliers, and shippers, wired to logistics and ERP.",
            },
            {
                label: "CrissCrossConneX",
                url: "https://crisscrossconnex.co.jp/",
                text: "Built real-time messaging over GraphQL subscriptions, events, and membership approvals for a members-only trade and logistics network (1,300+ members in 120+ countries), on React and a Go API.",
            },
            {
                label: "iBOARD",
                text: "Built sales analytics dashboards, permission-based views, and quote-to-order flows for Irie Co., Ltd.",
            },
        ],
        tech: ["Next.js", "React", "TypeScript", "GraphQL", "Apollo", "Go", "Chakra UI", "Tailwind CSS"],
    },
    {
        title: "Senior Software Engineer",
        company: "UMR Labs",
        companyUrl: "https://umrlabs.com/",
        start: "2023",
        end: "2024",
        bullets: [
            {
                label: "Webaccess",
                url: "https://webaccess.ai/",
                text: "Led the WCAG/ADA accessibility service through two versions: a vanilla JavaScript plugin that drops into any site, then the Next.js web app and component library on Laravel REST APIs.",
            },
            {
                label: "Pintoe",
                text: "Led web and mobile through two versions; built WebRTC calls and live streaming from scratch.",
            },
            {
                label: "Sentinel EP",
                text: "As lead engineer, guided the team and architected the Vue.js frontend on a Laravel Blade backend.",
            },
        ],
        tech: ["Next.js", "TypeScript", "Vue.js", "Vuex", "Redux", "WebRTC", "WebSocket", "Tailwind CSS", "Laravel"],
    },
    {
        title: "Software Engineer",
        company: "iQuantile",
        companyUrl: "https://www.iquantile.com/",
        start: "2022",
        end: "2023",
        bullets: [
            {
                label: "Quantibly",
                url: "https://quantibly.com/",
                text: "Led the end-to-end Vue.js rewrite of a SaaS platform for 100+ non-profit clients, through launch.",
            },
            "Mentored 5+ junior engineers through code reviews, pair programming, and architecture decisions.",
            "Built the client admin across the stack in Nuxt.js and Django, with fundraising, reporting, and donor modules.",
        ],
        tech: ["Vue.js", "Nuxt.js", "Vuex", "Tailwind CSS", "Django"],
    },
    {
        title: "Software Developer",
        company: "Joules Labs",
        companyUrl: "https://www.jouleslabs.com/",
        start: "2018",
        end: "2022",
        bullets: [
            {
                label: "Crowdfundly",
                url: "https://crowdfundly.com/",
                text: "Built a multi-tenant crowdfunding SaaS in Nuxt.js serving 10,000+ active clients, including the admin panel and a reusable component library, on Laravel REST APIs.",
            },
            "Shipped a companion WordPress plugin with the plugin team, extending the SaaS to 1,000+ WordPress sites.",
        ],
        tech: ["Nuxt.js", "Vue.js", "Vuex", "Tailwind CSS", "Laravel", "WordPress"],
    },
    {
        title: "Web Developer",
        company: "Kodeeo",
        companyUrl: "https://www.kodeeo.com/",
        start: "2017",
        end: "2018",
        bullets: [
            "Coded client marketing and product pages with HTML, SCSS, and JavaScript, integrating PHP/Laravel REST APIs.",
        ],
    },
];

// ─── Data: open source ────────────────────────────────────────────────────────
// npm download figures are all-time totals from the npm API (checked Dec 2026),
// rounded down so they stay true as the counts grow. OwnDesk's test count is
// the sum of the suites in its README (295 unit + 5 UI tests); all 65 of its
// commits are co-authored with Claude Code.
const openSource: OpenSourceProject[] = [
    {
        name: "OwnDesk",
        url: "https://github.com/im-fahad/OwnDesk",
        text: "End-to-end encrypted WebRTC remote desktop for your own Macs, from a Mac, Android phone, or iPhone, with no account, cloud, or open ports. Built agent-first with Claude Code in Swift, Kotlin, and TypeScript; 330+ tests.",
    },
    {
        name: "@glitchlab/react-video-player",
        url: "https://www.npmjs.com/package/@glitchlab/react-video-player",
        demoUrl: "https://video-player-playgraound.vercel.app/",
        text: "Lightweight HLS video player for React (~17 KB gzipped) with quality switching, captions, chapters, and thumbnail seek previews. 2,800+ downloads on npm.",
    },
    {
        name: "@glitchlab/vue-video-player",
        url: "https://www.npmjs.com/package/@glitchlab/vue-video-player",
        demoUrl: "https://video-player-playgraound.vercel.app/",
        text: "Vue 3 port of the player with the same API, built on the Composition API. 1,900+ downloads on npm.",
    },
    {
        name: "@glitchlab/accessify",
        url: "https://www.npmjs.com/package/@glitchlab/accessify",
        demoUrl: "https://accessify-playground.vercel.app/",
        text: "MIT-licensed accessibility widget with font sizing, color modes, dyslexia aids, keyboard navigation, and a built-in WCAG scanner. 4,300+ downloads on npm.",
    },
    {
        name: "OwnSpace",
        url: "https://github.com/im-fahad/OwnSpace",
        text: "Free, offline SwiftUI Mac cleaner and file organizer: caches, Xcode leftovers, duplicates, and photos by face.",
    },
];

// ─── Data: freelance ──────────────────────────────────────────────────────────
// Each entry is "what the product is: what I did", kept to one printed line so
// the résumé stays on two A4 pages. Same order and work as the home page and
// resume-freelance; Floatpic's product line is from its own site.
const freelance: FreelanceProject[] = [
    {
        name: "Traders Connect",
        url: "https://tradersconnect.com/",
        text: "Copy-trading platform: redesigned the dashboard, analytics, and broker comparison, with real-time account data.",
        tech: ["Next.js", "TypeScript", "Tailwind CSS"],
    },
    {
        name: "AI or NOT",
        url: "https://www.aiornot.com/",
        text: "AI-generated content detection SaaS: launched the PayPal premium subscription flow and added CSV report export.",
        tech: ["Next.js", "TypeScript", "AWS Amplify"],
    },
    {
        name: "Floatpic",
        url: "https://floatpic.com/",
        text: "Online store for art printed on glass: built the end-to-end PayPal checkout, from cart to order confirmation.",
        tech: ["Next.js", "TypeScript", "AWS Amplify"],
    },
];

// ─── Print rules (scoped to this page) ────────────────────────────────────────
// Global base styles give the body a dark background, so force white on paper,
// and hide the site-wide Accessify widget, which has no print styles of its own.
// 10mm top and bottom (12mm before Floatpic was added) keeps it on two pages.
const printCss = `
@page { size: A4; margin: 10mm 14mm; }
@media print {
    html, body { background: #fff !important; }
    .accessify-root, .accessify-trigger, .accessify-panel { display: none !important; }
}
`;

// ─── Styles ───────────────────────────────────────────────────────────────────
// The global base layer makes headings and links white and paragraphs light,
// so every text element below sets its own color and weight.
// A4 width on desktop; full width with smaller padding on phones. Print ignores both.
const sheet = "mx-auto w-full max-w-[21cm] bg-white px-5 pt-8 pb-24 sm:px-[14mm] sm:py-[12mm] text-[12.5px] font-normal leading-[1.45] text-gray-800 shadow-2xl print:max-w-none print:w-auto print:p-0 print:shadow-none";
const sectionTitle = "mt-5 mb-2 border-b border-gray-300 pb-1 text-[12.5px] font-bold uppercase text-primary-900 break-after-avoid";
const link = "text-secondary-700 hover:underline focus-visible:underline focus-visible:outline-none";
// Teal is kept for links that are only links (header contacts, "Live demo").
// Names that happen to be links (companies, projects, packages) stay dark so
// linked and unlinked names look the same; they turn teal on hover.
const linkHover = "hover:text-secondary-700 hover:underline focus-visible:text-secondary-700 focus-visible:underline focus-visible:outline-none";
const nameLink = `text-gray-900 ${linkHover}`;
const orgName = "font-medium text-gray-700";
const orgLink = `${orgName} ${linkHover}`;
const muted = "text-gray-500";
const bulletList = "mt-1 list-disc space-y-0.5 pl-[1.15em] marker:text-gray-400 [&>li]:break-inside-avoid";
const techLine = "mt-1 text-[11.5px] font-normal text-gray-600";

// ─── Renderers ────────────────────────────────────────────────────────────────
// Anchors stay inline (never flex/block) so Chrome's "Save as PDF" keeps them clickable.
const ExternalLink = ({ href, children, className = link }: { href: string; children: React.ReactNode; className?: string }) => (
    <a href={href} target="_blank" rel="noreferrer noopener" className={className}>{children}</a>
);

// Joins inline items with a middle dot.
const Dotted = ({ items }: { items: React.ReactNode[] }) => (
    <>
        {items.map((item, i) => (
            <span key={i}>
                {i > 0 && <span className={muted} aria-hidden="true"> · </span>}
                {item}
            </span>
        ))}
    </>
);

const renderBullet = (bullet: Bullet, key: number) => (
    <li key={key}>
        {typeof bullet === "string" ? bullet : (
            <>
                <span className="font-semibold text-gray-900">
                    {bullet.url ? <ExternalLink href={bullet.url} className={nameLink}>{bullet.label}</ExternalLink> : bullet.label}:
                </span>{" "}
                {bullet.text}
            </>
        )}
    </li>
);

// Unlike v5, a long role (5+ bullets) may run onto the next page, so page 1 has
// no big gap; its title (and context line) stays with the first bullet, and no
// bullet is split. A short role moves to the next page whole, so a recruiter
// never meets bullets cut off from their company.
const renderRole = (role: Role, key: number) => (
    <article key={key} className={`mb-3.5 last:mb-0 ${role.bullets.length <= 4 ? "break-inside-avoid" : ""}`}>
        <div className="flex items-baseline justify-between gap-4 break-after-avoid">
            <h3 className="text-[13px] font-semibold text-gray-900">
                {role.title}
                <span className={`${muted} font-normal`}>, </span>
                {role.companyUrl
                    ? <ExternalLink href={role.companyUrl} className={orgLink}>{role.company}</ExternalLink>
                    : <span className={orgName}>{role.company}</span>}
            </h3>
            <p className="shrink-0 text-[12px] font-medium text-gray-700 tabular-nums">{role.start} – {role.end}</p>
        </div>
        {role.context && <p className="mt-0.5 font-normal italic text-gray-600 break-after-avoid">{role.context}</p>}
        <ul className={bulletList}>{role.bullets.map((bullet, i) => renderBullet(bullet, i))}</ul>
        {role.tech && (
            <p className={techLine}><span className="font-medium text-gray-700">Tech:</span> {role.tech.join(", ")}</p>
        )}
    </article>
);

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function ResumeV6() {
    return (
        <div className={`${inter.className} min-h-screen bg-primary-900 sm:py-10 print:min-h-0 print:bg-white print:py-0`}>
            <style dangerouslySetInnerHTML={{ __html: printCss }} />
            <PrintButton />

            <main id="resumeV6" className={sheet}>
                {/* Header */}
                <header>
                    <h1 className="text-[26px] font-bold leading-tight text-primary-900">{person.name}</h1>
                    <p className="mt-0.5 text-[14px] font-medium text-secondary-700">{person.title}</p>
                    <p className="mt-2 font-normal text-gray-700">
                        <Dotted items={[
                            person.location,
                            <a key="phone" href={person.phone.href} className={link}>{person.phone.label}</a>,
                            <a key="email" href={`mailto:${person.email}`} className={link}>{person.email}</a>,
                        ]} />
                    </p>
                    <p className="mt-0.5 font-normal text-gray-700">
                        <Dotted items={links.map((l) => <ExternalLink key={l.url} href={l.url}>{l.label}</ExternalLink>)} />
                    </p>
                </header>

                {/* Summary */}
                <section>
                    <h2 className={sectionTitle}>Summary</h2>
                    <p className="font-normal">{summary}</p>
                </section>

                {/* Skills */}
                <section>
                    <h2 className={sectionTitle}>Skills</h2>
                    <ul className="space-y-0.5">
                        {skills.map((s) => (
                            <li key={s.group}>
                                <span className="font-semibold text-gray-900">{s.group}:</span> {s.items.join(", ")}
                            </li>
                        ))}
                    </ul>
                </section>

                {/* Experience */}
                <section>
                    <h2 className={sectionTitle}>Experience</h2>
                    {experience.map((role, i) => renderRole(role, i))}
                </section>

                {/* Open source */}
                <section className="break-inside-avoid">
                    <h2 className={sectionTitle}>Open Source</h2>
                    <ul className="space-y-1.5">
                        {openSource.map((pkg) => (
                            <li key={pkg.name}>
                                <h3 className="text-[13px] font-semibold text-gray-900">
                                    <ExternalLink href={pkg.url} className={nameLink}>{pkg.name}</ExternalLink>
                                    {pkg.demoUrl && (
                                        <span className="font-normal">
                                            <span className={muted}> · </span>
                                            <ExternalLink href={pkg.demoUrl}>Live demo</ExternalLink>
                                        </span>
                                    )}
                                </h3>
                                <p className="font-normal">{pkg.text}</p>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* Freelance */}
                <section className="break-inside-avoid">
                    <h2 className={sectionTitle}>Freelance Projects</h2>
                    <ul className="space-y-1.5">
                        {freelance.map((project) => (
                            <li key={project.name}>
                                <h3 className="text-[13px] font-semibold text-gray-900">
                                    <ExternalLink href={project.url} className={nameLink}>{project.name}</ExternalLink>
                                    <span className="text-[11.5px] font-normal text-gray-600"><span className={muted}> · </span>{project.tech.join(", ")}</span>
                                </h3>
                                <p className="font-normal">{project.text}</p>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* Education & languages */}
                <section className="break-inside-avoid">
                    <h2 className={sectionTitle}>Education</h2>
                    <div className="flex items-baseline justify-between gap-4">
                        <h3 className="text-[13px] font-semibold text-gray-900">
                            {"B.Sc. in Mechatronics Engineering"}
                            <span className={`${muted} font-normal`}>, </span>
                            <ExternalLink href="https://wub.edu.bd/" className={orgLink}>World University of Bangladesh</ExternalLink>
                        </h3>
                        <p className="shrink-0 text-[12px] font-medium text-gray-700">2022</p>
                    </div>

                    <h2 className={sectionTitle}>Languages</h2>
                    <p className="font-normal">Bengali (native), English (professional working proficiency)</p>
                </section>
            </main>
        </div>
    );
}
