// Content only the /pro landing shows. Everything else (person, projects,
// jobs, packages, posts, stats) comes from ../editorial/content.ts, so the two
// versions never disagree. Every claim here is one résumé v6 or that file
// already makes:
//   - 1,200+ commits co-authored with Claude Code and 900+ mobile tests at IDEEZA
//   - Webaccess at UMR Labs; Accessify's 4,300+ npm downloads
//   - mentoring 5+ junior engineers at iQuantile
import { mdiAccountGroupOutline, mdiCreationOutline, mdiHumanHandsup, mdiLayersTripleOutline } from "@mdi/js";

import { jobs } from "../editorial/content";

// The facts in the hero's profile card.
export const profile = [
    { label: "Currently", value: "Senior Software Engineer, IDEEZA" },
    { label: "Experience", value: "8+ years, web and mobile" },
    { label: "Focus", value: "AI products, prompt to billing" },
    { label: "Based in", value: "Dhaka, Bangladesh · UTC+6" },
    { label: "Teams in", value: "Japan, the US, Bangladesh" },
];

// Every employer, then the freelance clients, in the order of the experience list.
export const teams = jobs.flatMap((job) =>
    job.company === "Freelance"
        ? job.points.flatMap((point) => (typeof point === "string" ? [] : [point.label]))
        : [job.company],
);

export const principles = [
    {
        icon: mdiCreationOutline,
        title: "Agent-first, backed by tests",
        text: "I build with Claude Code and Cursor every day, and back the speed with tests, so fast never has to mean fragile.",
        proof: "1,200+ co-authored commits and 900+ mobile tests at IDEEZA",
    },
    {
        icon: mdiLayersTripleOutline,
        title: "The whole product, not one layer",
        text: "I build the side of AI products people touch, end to end: the prompt flow, live progress, payments and the admin tools behind them.",
        proof: "Prompt-to-build, live AI jobs and credit billing, on web and mobile",
    },
    {
        icon: mdiHumanHandsup,
        title: "Accessible by default",
        text: "Interfaces should work for everyone. I've built WCAG tooling into products, and an open-source widget any site can drop in.",
        proof: "Webaccess at UMR Labs, and Accessify with 4,300+ npm downloads",
    },
    {
        icon: mdiAccountGroupOutline,
        title: "Bring the team along",
        text: "Seniority is also the people around you: code reviews, pairing, and architecture decisions others can build on.",
        proof: "Mentored 5+ junior engineers at iQuantile",
    },
];

// A recruiter-friendly cut of résumé v6's skills.
export const stack = [
    {
        group: "AI products",
        items: ["Agentic AI workflows", "AI copilot and chat UX", "Streaming job progress", "Multimodal generation", "Voice input", "Usage metering and billing"],
    },
    {
        group: "AI-assisted development",
        items: ["Claude Code", "Cursor", "Agentic coding workflows", "AI code review"],
    },
    {
        group: "Web and mobile",
        items: ["TypeScript", "React", "Next.js", "React Native", "Expo", "Vue.js", "Nuxt.js", "Tailwind CSS", "Swift", "Kotlin"],
    },
    {
        group: "Real-time and APIs",
        items: ["WebSocket", "WebRTC", "GraphQL", "REST", "Node.js", "RBAC", "End-to-end encryption"],
    },
    {
        group: "Quality and tooling",
        items: ["Jest", "Vitest", "React Native Testing Library", "WCAG and ADA", "GitHub Actions", "Docker", "Sentry", "Figma"],
    },
];
