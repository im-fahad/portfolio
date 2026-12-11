// Editorial home page: one calm column, big type, proof first.
// Server component; the only client code is the theme switch and the
// copy-email button. Content lives in ./content.ts.
import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import { Instrument_Serif } from "next/font/google";
import {
    mdiArrowTopRight,
    mdiEmailOutline,
    mdiGithub,
    mdiGitlab,
    mdiLinkedin,
    mdiNpm,
    mdiTrayArrowDown,
} from "@mdi/js";

import avatar from "../../../public/images/avatar.jpg";
import CopyEmail from "./CopyEmail";
import Icon from "./Icon";
import ThemeToggle from "./ThemeToggle";
import {
    jobs,
    packages,
    person,
    posts,
    projects,
    socials,
    stats,
    type Job,
    type Link,
    type Point,
    type Project,
    type SocialLabel,
} from "./content";
import { themeScript } from "./theme";

// Self-hosted and preloaded by next/font. Next 14.1 has no metrics for this
// font to build a size-matched fallback, so that step is switched off.
const display = Instrument_Serif({
    subsets: ["latin"],
    weight: "400",
    style: ["normal", "italic"],
    variable: "--font-display",
    display: "swap",
    adjustFontFallback: false,
});

// Simple Icons' Medium mark; @mdi/js has none.
const mdiMedium =
    "M2.846 6.887c.03-.295-.083-.586-.303-.784l-2.24-2.7v-.403H7.26l5.378 11.795 4.728-11.795H24v.403l-1.917 1.837c-.165.126-.247.333-.213.538v13.498c-.034.204.048.411.213.538l1.871 1.837v.403h-9.412v-.403l1.939-1.882c.19-.19.19-.246.19-.538V8.69l-5.389 13.688h-.728L4.278 8.69v9.174c-.052.386.076.774.347 1.052l2.521 3.058v.404H0v-.404l2.521-3.058c.27-.279.39-.668.325-1.052V6.887z";

const socialIcons: Record<SocialLabel, string> = {
    GitHub: mdiGithub,
    LinkedIn: mdiLinkedin,
    npm: mdiNpm,
    GitLab: mdiGitlab,
    Medium: mdiMedium,
};

const sections = [
    { id: "work", label: "Work" },
    { id: "experience", label: "Experience" },
    { id: "open-source", label: "Open source" },
    { id: "writing", label: "Writing" },
];

// ─── Shared styles ────────────────────────────────────────────────────────────
const wrap = "mx-auto w-full max-w-[760px] px-6 sm:px-8";
const section = "scroll-mt-20 pt-28 sm:pt-36";
const external = { target: "_blank", rel: "noreferrer noopener" } as const;
const buttonPrimary =
    "inline-flex items-center gap-2 rounded-full bg-ed-ink px-5 py-2.5 text-sm font-medium text-ed-paper transition-opacity hover:opacity-85";
const buttonSecondary =
    "inline-flex items-center gap-2 rounded-full border border-ed-line px-5 py-2.5 text-sm font-medium text-ed-ink transition-colors hover:border-ed-ink/30 hover:bg-ed-ink/[0.03]";
// Year column shared by the experience and writing lists so they line up.
const yearColumn = "sm:w-[148px] sm:shrink-0";

// Staggers the hero's entrance animation.
const delay = (ms: number) => ({ "--ed-delay": `${ms}ms` }) as CSSProperties;

// ─── Pieces ───────────────────────────────────────────────────────────────────
function ArrowLink({ link }: Readonly<{ link: Link }>) {
    return (
        <a href={link.url} {...external} className="group/link inline-flex items-center gap-1 font-medium text-ed-ink transition-colors hover:text-ed-accent">
            {link.label}
            <Icon
                path={mdiArrowTopRight}
                className="h-3.5 w-3.5 transition-transform group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5 motion-reduce:transition-none"
            />
        </a>
    );
}

function SectionHeading({ id, title, note }: Readonly<{ id: string; title: string; note?: ReactNode }>) {
    return (
        <div className="flex items-end justify-between gap-6 border-b border-ed-line pb-5">
            <h2 id={id} className="font-display text-[36px] leading-none text-ed-ink sm:text-[42px]">{title}</h2>
            {note && <p className="pb-1 text-right text-sm text-ed-muted">{note}</p>}
        </div>
    );
}

// Where the image sits in its frame, and the widths it is drawn at.
const frames = {
    screen: { box: "inset-x-[7%] rounded-t-[10px]", sizes: "(min-width: 768px) 600px, 86vw" },
    panel: { box: "left-1/2 w-[40%] -translate-x-1/2 rounded-t-[12px]", sizes: "(min-width: 768px) 280px, 40vw" },
};

function ProjectCard({ project }: Readonly<{ project: Project }>) {
    const [primary] = project.links;
    const frame = frames[project.frame];
    return (
        <article className="ed-reveal group">
            {/* Screenshot on a soft color wash, bleeding off the bottom edge. */}
            <div
                className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-ed-mat ring-1 ring-inset ring-ed-line"
                style={{ backgroundImage: project.tint }}
            >
                <div className={`absolute -bottom-px top-[9%] ${frame.box} overflow-hidden shadow-[0_24px_60px_-20px_rgb(0_0_0/0.45)] ring-1 ring-black/10 transition-transform duration-500 ease-out group-hover:-translate-y-1.5 motion-reduce:transition-none dark:ring-white/10`}>
                    <Image
                        src={project.image}
                        alt={project.alt}
                        fill
                        placeholder="blur"
                        quality={90}
                        sizes={frame.sizes}
                        className={`object-cover ${project.focus}`}
                    />
                </div>
            </div>

            <div className="mt-7">
                <p className="text-[12px] font-medium uppercase tracking-[0.09em] text-ed-muted">{project.meta}</p>
                <h3 className="mt-3 font-display text-[30px] leading-[1.1] text-ed-ink sm:text-[36px]">
                    <a href={primary.url} {...external} className="transition-colors hover:text-ed-accent">
                        {project.title}
                    </a>
                </h3>
                <p className="mt-4 text-[16px] leading-[1.7] text-ed-ink-2">{project.summary}</p>

                <dl className="mt-7 grid grid-cols-3 gap-4 border-y border-ed-line py-5">
                    {project.metrics.map((metric) => (
                        <div key={metric.label} className="flex flex-col-reverse justify-end gap-1.5">
                            <dt className="text-[13px] leading-snug text-ed-muted">{metric.label}</dt>
                            <dd className="font-display text-[28px] leading-none text-ed-ink sm:text-[34px]">{metric.value}</dd>
                        </div>
                    ))}
                </dl>

                <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
                    <p className="text-[13px] text-ed-muted">{project.tech.join(" · ")}</p>
                    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                        {project.links.map((link) => (
                            <li key={link.url}><ArrowLink link={link} /></li>
                        ))}
                    </ul>
                </div>
            </div>
        </article>
    );
}

function PointText({ point }: Readonly<{ point: Point }>) {
    if (typeof point === "string") return <>{point}</>;
    const label = point.url
        ? <a href={point.url} {...external} className="underline decoration-ed-line underline-offset-4 transition-colors hover:decoration-ed-ink">{point.label}</a>
        : point.label;
    return (
        <>
            <span className="font-medium text-ed-ink">{label}</span>: {point.text}
        </>
    );
}

function JobRow({ job }: Readonly<{ job: Job }>) {
    return (
        <li className="ed-reveal flex flex-col gap-2 border-b border-ed-line py-8 sm:flex-row sm:gap-8">
            <p className={`${yearColumn} text-sm tabular-nums text-ed-muted sm:pt-[3px]`}>{job.period}</p>
            <div className="min-w-0 flex-1">
                <h3 className="text-[17px] font-semibold tracking-tight text-ed-ink">
                    {job.url
                        ? <a href={job.url} {...external} className="transition-colors hover:text-ed-accent">{job.company}</a>
                        : job.company}
                    <span className="font-normal text-ed-muted"> · {job.role}</span>
                </h3>
                {job.context && <p className="mt-1 text-[15px] text-ed-ink-2">{job.context}</p>}
                <ul className="mt-3 space-y-2 text-[15px] leading-[1.65] text-ed-ink-2">
                    {job.points.map((point) => (
                        <li
                            key={typeof point === "string" ? point : point.label}
                            className="relative pl-5 before:absolute before:left-0 before:top-[0.82em] before:h-px before:w-2.5 before:bg-ed-muted/70"
                        >
                            <PointText point={point} />
                        </li>
                    ))}
                </ul>
                {job.tech && <p className="mt-4 text-[13px] text-ed-muted">{job.tech.join(" · ")}</p>}
            </div>
        </li>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function Editorial() {
    return (
        <div className={`ed ${display.variable} min-h-screen bg-ed-paper font-normal text-ed-ink antialiased`}>
            {/* Sets the theme class before first paint. */}
            <script dangerouslySetInnerHTML={{ __html: themeScript }} />

            <a
                href="#main"
                className="sr-only rounded-full bg-ed-ink px-4 py-2 text-sm font-medium text-ed-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50"
            >
                Skip to content
            </a>

            {/* ── Header ── */}
            <header className="sticky top-0 z-40 border-b border-ed-line/60 bg-ed-paper/75 backdrop-blur-xl">
                <div className={`${wrap} flex h-16 items-center justify-between gap-4`}>
                    <a href="#top" className="text-[15px] font-semibold tracking-tight text-ed-ink">{person.name}</a>
                    <div className="flex items-center gap-1">
                        <nav aria-label="Sections" className="hidden sm:block">
                            <ul className="flex items-center">
                                {sections.map((s) => (
                                    <li key={s.id}>
                                        <a href={`#${s.id}`} className="rounded-full px-3 py-1.5 text-sm text-ed-muted transition-colors hover:text-ed-ink">
                                            {s.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                        <ThemeToggle />
                    </div>
                </div>
            </header>

            <main id="main" className={wrap}>
                {/* ── Hero ── */}
                <section id="top" aria-labelledby="hero-title" className="scroll-mt-20 pt-16 sm:pt-24">
                    <div className="ed-rise flex items-center gap-4">
                        <Image
                            src={avatar}
                            alt=""
                            width={56}
                            height={56}
                            priority
                            className="h-14 w-14 rounded-full object-cover ring-1 ring-ed-line"
                        />
                        <div>
                            <p className="text-[15px] font-semibold text-ed-ink">{person.name}</p>
                            <p className="mt-0.5 text-sm text-ed-muted">{person.title} · {person.location}</p>
                        </div>
                    </div>

                    <h1
                        id="hero-title"
                        style={delay(80)}
                        className="ed-rise mt-10 font-display text-[46px] leading-[1.02] tracking-[-0.015em] text-ed-ink sm:mt-12 sm:text-[66px]"
                    >
                        I build <em className="italic">AI products</em> on web and mobile, from the prompt box to the billing page.
                    </h1>

                    <p style={delay(160)} className="ed-rise mt-7 max-w-[600px] text-[17px] leading-[1.7] text-ed-ink-2">
                        I&apos;m a senior engineer at IDEEZA, where I build an agentic AI platform that turns product
                        ideas into hardware designs. Before that: WebRTC, Web3 and accessibility work for teams in Japan,
                        the US and Bangladesh. I work agent-first with Claude Code and Cursor, backed by tests.
                    </p>

                    <div style={delay(240)} className="ed-rise mt-9 flex flex-wrap items-center gap-3">
                        <a href={person.resume} download="Abdullah_Al_Fahad_Resume.pdf" className={buttonPrimary}>
                            <Icon path={mdiTrayArrowDown} />
                            Download résumé
                        </a>
                        <a href={`mailto:${person.email}`} className={buttonSecondary}>
                            <Icon path={mdiEmailOutline} />
                            Email me
                        </a>
                        <ul className="ml-1 flex items-center">
                            {socials.slice(0, 3).map((s) => (
                                <li key={s.label}>
                                    <a
                                        href={s.url}
                                        {...external}
                                        aria-label={s.label}
                                        title={s.label}
                                        className="grid h-10 w-10 place-items-center rounded-full text-ed-muted transition-colors hover:bg-ed-ink/5 hover:text-ed-ink"
                                    >
                                        <Icon path={socialIcons[s.label]} className="h-5 w-5" />
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Label first in the DOM (dt before dd), number shown on top; justify-end
                        keeps the numbers level when labels wrap to different heights. */}
                    <dl style={delay(320)} className="ed-rise mt-16 grid grid-cols-2 gap-x-8 gap-y-8 border-t border-ed-line pt-8 sm:grid-cols-4">
                        {stats.map((stat) => (
                            <div key={stat.label} className="flex flex-col-reverse justify-end gap-2">
                                <dt className="text-[13px] leading-snug text-ed-muted">{stat.label}</dt>
                                <dd className="font-display text-[42px] leading-none text-ed-ink sm:text-[44px]">{stat.value}</dd>
                            </div>
                        ))}
                    </dl>
                </section>

                {/* ── Selected work ── */}
                <section id="work" aria-labelledby="work-title" className={section}>
                    <SectionHeading id="work-title" title="Selected work" />
                    <div className="mt-12 space-y-24">
                        {projects.map((project) => (
                            <ProjectCard key={project.name} project={project} />
                        ))}
                    </div>
                </section>

                {/* ── Experience ── */}
                <section id="experience" aria-labelledby="experience-title" className={section}>
                    <SectionHeading id="experience-title" title="Experience" note="2017 – now" />
                    <ol>
                        {jobs.map((job) => (
                            <JobRow key={job.company} job={job} />
                        ))}
                    </ol>
                    <p className="mt-8 text-sm">
                        <a href={person.resume} download="Abdullah_Al_Fahad_Resume.pdf" className="group/link inline-flex items-center gap-2 font-medium text-ed-ink transition-colors hover:text-ed-accent">
                            <Icon path={mdiTrayArrowDown} />
                            Full résumé (PDF)
                        </a>
                    </p>
                </section>

                {/* ── Open source ── */}
                <section id="open-source" aria-labelledby="open-source-title" className={section}>
                    <SectionHeading id="open-source-title" title="Open source" note="9,000+ npm downloads" />
                    <ul className="divide-y divide-ed-line border-b border-ed-line">
                        {packages.map((pkg) => (
                            <li key={pkg.name} className="ed-reveal flex items-start justify-between gap-6 py-7 sm:gap-10">
                                <div className="min-w-0">
                                    <h3 className="font-mono text-[14px] font-semibold text-ed-ink">{pkg.name}</h3>
                                    <p className="mt-2 text-[15px] leading-[1.65] text-ed-ink-2">{pkg.text}</p>
                                    <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                                        {pkg.links.map((link) => (
                                            <li key={link.label}><ArrowLink link={link} /></li>
                                        ))}
                                    </ul>
                                </div>
                                {pkg.downloads && (
                                    <p className="shrink-0 text-right">
                                        <span className="font-display text-[28px] leading-none text-ed-ink sm:text-[34px]">{pkg.downloads}</span>
                                        <span className="mt-1 block text-[13px] text-ed-muted">downloads</span>
                                    </p>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>

                {/* ── Writing ── */}
                <section id="writing" aria-labelledby="writing-title" className={section}>
                    <SectionHeading id="writing-title" title="Writing" note="on Medium" />
                    <ul className="divide-y divide-ed-line border-b border-ed-line">
                        {posts.map((post) => (
                            <li key={post.url} className="ed-reveal">
                                <a href={post.url} {...external} className="group/post flex items-baseline gap-5 py-5 sm:gap-8">
                                    <span className={`${yearColumn} w-10 shrink-0 text-sm tabular-nums text-ed-muted`}>{post.year}</span>
                                    <span className="flex-1 text-[16px] leading-snug text-ed-ink transition-colors group-hover/post:text-ed-accent">
                                        {post.title}
                                    </span>
                                    <Icon
                                        path={mdiArrowTopRight}
                                        className="h-4 w-4 shrink-0 self-center text-ed-muted transition-transform group-hover/post:-translate-y-0.5 group-hover/post:translate-x-0.5 motion-reduce:transition-none"
                                    />
                                </a>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* ── Contact ── */}
                <section id="contact" aria-labelledby="contact-title" className={section}>
                    <div className="ed-reveal">
                        <h2 id="contact-title" className="font-display text-[46px] leading-[1.02] tracking-[-0.015em] text-ed-ink sm:text-[66px]">
                            Building something with AI? <em className="italic text-ed-muted">Let&apos;s talk.</em>
                        </h2>
                        <p className="mt-6 max-w-[540px] text-[17px] leading-[1.7] text-ed-ink-2">
                            Email is the best way to reach me. I&apos;m in Dhaka (UTC+6) and have worked with teams in
                            Japan, the US and Bangladesh.
                        </p>
                        <div className="mt-9 flex flex-wrap items-center gap-3">
                            <a href={`mailto:${person.email}`} className={buttonPrimary}>
                                <Icon path={mdiEmailOutline} />
                                {person.email}
                            </a>
                            <CopyEmail email={person.email} />
                        </div>
                    </div>
                </section>
            </main>

            {/* ── Footer ── */}
            <footer className="mt-28 border-t border-ed-line sm:mt-36">
                {/* Extra bottom room below lg so the Accessify button never covers the links. */}
                <div className={`${wrap} flex flex-col gap-5 pb-28 pt-10 text-sm text-ed-muted sm:flex-row sm:items-center sm:justify-between lg:pb-10`}>
                    <p>© {new Date().getFullYear()} {person.name}</p>
                    <ul className="flex flex-wrap gap-x-5 gap-y-2">
                        {socials.map((s) => (
                            <li key={s.label}>
                                <a href={s.url} {...external} className="transition-colors hover:text-ed-ink">{s.label}</a>
                            </li>
                        ))}
                    </ul>
                </div>
            </footer>
        </div>
    );
}
