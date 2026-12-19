// Professional home page (/pro): a wider, structured take on /editorial.
// What a reviewer needs in the first screen (who, what, proof, how to reach
// me), then work, approach, experience, stack, open source and writing, each
// opened by a one-line statement instead of a bare label.
// Server component; the only client code is the theme switch and the
// copy-email button. Shared content lives in ../editorial/content.ts and the
// /pro-only content in ./content.ts.
import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import { mdiArrowTopRight, mdiCheck, mdiEmailOutline, mdiTrayArrowDown } from "@mdi/js";

import avatar from "../../../public/images/avatar.jpg";
import CopyEmail from "../editorial/CopyEmail";
import Icon from "../editorial/Icon";
import PackageName from "../editorial/PackageName";
import ThemeToggle from "../editorial/ThemeToggle";
import { ArrowLink, PointText, external } from "../editorial/links";
import { jobs, packages, person, posts, projects, socials, stats, type Job, type Project } from "../editorial/content";
import { display, sans } from "../editorial/fonts";
import { socialIcons } from "../editorial/socialIcons";
import { themeScript } from "../editorial/theme";
import { principles, profile, stack, teams } from "./content";

// ─── Shared styles ────────────────────────────────────────────────────────────
// A display heading: Inter Tight, semibold, with a little negative tracking.
const headline = "font-display font-semibold text-ed-ink";
const wrap = "mx-auto w-full max-w-[1120px] px-6 sm:px-8";
const section = "scroll-mt-20 pt-24 sm:pt-32";
const card = "rounded-2xl border border-ed-line bg-ed-surface";
const chip = "rounded-full border border-ed-line px-2.5 py-1 text-[12px] leading-none text-ed-ink-2";
// Label column shared by the experience and stack rows so they line up.
const rail = "md:grid-cols-[200px_minmax(0,1fr)] md:gap-10";
const buttonPrimary =
    "inline-flex items-center gap-2 rounded-full bg-ed-ink px-5 py-2.5 text-sm font-medium text-ed-paper transition-opacity hover:opacity-85";
const buttonSecondary =
    "inline-flex items-center gap-2 rounded-full border border-ed-line bg-ed-surface px-5 py-2.5 text-sm font-medium text-ed-ink transition-colors hover:border-ed-ink/30";

const nav = [
    { id: "work", label: "Work" },
    { id: "approach", label: "Approach" },
    { id: "experience", label: "Experience" },
    { id: "stack", label: "Stack" },
    { id: "open-source", label: "Open source" },
];

// Staggers the hero's entrance animation.
const delay = (ms: number) => ({ "--ed-delay": `${ms}ms` }) as CSSProperties;

// ─── Pieces ───────────────────────────────────────────────────────────────────
function SectionHeader({ id, eyebrow, title, aside }: Readonly<{ id: string; eyebrow: string; title: string; aside?: ReactNode }>) {
    return (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-10">
            <div className="max-w-[660px]">
                <p className="text-[13px] font-medium text-ed-accent">{eyebrow}</p>
                <h2 id={id} className={`mt-3 ${headline} text-balance text-[28px] leading-[1.15] tracking-[-0.015em] sm:text-[36px]`}>
                    {title}
                </h2>
            </div>
            {aside && <p className="shrink-0 text-sm text-ed-muted sm:pb-1.5">{aside}</p>}
        </div>
    );
}

function Chips({ items }: Readonly<{ items: string[] }>) {
    return (
        <ul className="flex flex-wrap gap-1.5">
            {items.map((item) => (
                <li key={item} className={chip}>{item}</li>
            ))}
        </ul>
    );
}

// Where the screenshot sits in its color wash, and the widths it is drawn at.
const frames = {
    screen: { box: "inset-x-[8%] rounded-t-[10px]", sizes: "(min-width: 1024px) 520px, 88vw" },
    panel: { box: "left-1/2 w-[42%] max-w-[250px] -translate-x-1/2 rounded-t-[12px]", sizes: "(min-width: 768px) 250px, 42vw" },
};

function Media({ project, className }: Readonly<{ project: Project; className: string }>) {
    const frame = frames[project.frame];
    return (
        <div className={`relative overflow-hidden bg-ed-mat ${className}`} style={{ backgroundImage: project.tint }}>
            <div className={`absolute -bottom-px top-[10%] ${frame.box} overflow-hidden shadow-[0_24px_60px_-20px_rgb(0_0_0/0.45)] ring-1 ring-black/10 transition-transform duration-500 ease-out group-hover:-translate-y-1.5 motion-reduce:transition-none dark:ring-white/10`}>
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
    );
}

// A project card. "wide" spans both columns, with the screenshot beside the
// text from lg up (on the right, or the left when flipped). Otherwise the screenshot sits
// on top, and the card's four parts are rows of a subgrid (see PairedCards), so
// two cards side by side keep their figures and links level.
function ProjectCard({ project, wide = false, flip = false }: Readonly<{ project: Project; wide?: boolean; flip?: boolean }>) {
    const [primary] = project.links;
    const x = wide ? "px-6 sm:px-8 lg:px-10" : "px-6 sm:px-8";
    const parts = (
        <>
            <div className={`${x} pt-6 sm:pt-8 ${wide ? "lg:pt-10" : ""}`}>
                <p className="text-[12px] font-medium uppercase tracking-[0.09em] text-ed-muted">{project.meta}</p>
                <h3 className={`mt-3 ${headline} text-balance text-[22px] leading-[1.22] tracking-[-0.01em] sm:text-[25px]`}>
                    <a href={primary.url} {...external} className="transition-colors hover:text-ed-accent">
                        {project.title}
                    </a>
                </h3>
                <p className="mt-4 text-[15px] leading-[1.7] text-ed-ink-2">{project.summary}</p>
            </div>
            {/* In a wide card, mt-auto pins the figures to the bottom. Not in a
                subgrid row, where it would push the shorter set down. */}
            <div className={`${x} pt-7 ${wide ? "mt-auto" : ""}`}>
                <dl className="grid grid-cols-3 gap-4 border-t border-ed-line pt-5">
                    {project.metrics.map((metric) => (
                        <div key={metric.label} className="flex flex-col-reverse justify-end gap-1.5">
                            <dt className="text-[12px] leading-snug text-ed-muted">{metric.label}</dt>
                            <dd className={`${headline} text-[22px] leading-none tracking-[-0.01em] sm:text-[26px]`}>{metric.value}</dd>
                        </div>
                    ))}
                </dl>
            </div>
            <div className={`${x} flex flex-col items-start gap-5 pb-6 pt-6 sm:pb-8 ${wide ? "lg:pb-10" : ""}`}>
                <Chips items={project.tech} />
                <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                    {project.links.map((link) => (
                        <li key={link.url}><ArrowLink link={link} /></li>
                    ))}
                </ul>
            </div>
        </>
    );

    if (wide) {
        return (
            <article className={`${card} ed-reveal group overflow-hidden md:col-span-2 lg:grid lg:grid-cols-2`}>
                <Media
                    project={project}
                    className={`aspect-[16/10] border-b border-ed-line lg:aspect-auto lg:min-h-[440px] lg:border-b-0 ${flip ? "lg:border-r" : "lg:order-last lg:border-l"}`}
                />
                <div className="flex flex-col">{parts}</div>
            </article>
        );
    }
    return (
        <article className={`${card} ed-reveal group flex flex-col overflow-hidden md:row-span-4 md:grid md:grid-rows-subgrid`}>
            <Media project={project} className="aspect-[16/10] border-b border-ed-line" />
            {parts}
        </article>
    );
}

// Two cards side by side, sharing four rows (screenshot, text, figures,
// links) so the parts of one line up with the parts of the other.
function PairedCards({ children }: Readonly<{ children: ReactNode }>) {
    return <div className="grid gap-5 md:col-span-2 md:grid-cols-2 md:gap-y-0">{children}</div>;
}

function JobRow({ job }: Readonly<{ job: Job }>) {
    return (
        <li className={`ed-reveal grid gap-2 p-6 sm:p-8 ${rail}`}>
            {job.period
                ? <p className="text-sm tabular-nums text-ed-muted md:pt-[3px]">{job.period}</p>
                : <span aria-hidden="true" className="hidden md:block" />}
            <div className="min-w-0">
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
                {job.tech && <div className="mt-4"><Chips items={job.tech} /></div>}
            </div>
        </li>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function Pro() {
    const [ideeza, owndesk, ownspace, accessify] = projects;
    return (
        <div className={`ed ${sans.variable} ${display.variable} min-h-screen bg-ed-paper font-ed font-normal text-ed-ink antialiased`}>
            {/* Sets the theme class before first paint. */}
            <script dangerouslySetInnerHTML={{ __html: themeScript }} />

            <a
                href="#main"
                className="sr-only rounded-full bg-ed-ink px-4 py-2 text-sm font-medium text-ed-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50"
            >
                Skip to content
            </a>

            {/* ── Header ── */}
            <header className="sticky top-0 z-40 border-b border-ed-line/70 bg-ed-paper/80 backdrop-blur-xl">
                <div className={`${wrap} flex h-16 items-center justify-between gap-4`}>
                    <a href="#top" className="flex items-center gap-3">
                        <Image src={avatar} alt="" width={28} height={28} className="h-7 w-7 rounded-full object-cover ring-1 ring-ed-line" />
                        <span className="text-[15px] font-semibold tracking-tight text-ed-ink">{person.name}</span>
                    </a>
                    <div className="flex items-center gap-1">
                        <nav aria-label="Sections" className="hidden lg:block">
                            <ul className="flex items-center">
                                {nav.map((s) => (
                                    <li key={s.id}>
                                        <a href={`#${s.id}`} className="rounded-full px-3 py-1.5 text-sm text-ed-muted transition-colors hover:text-ed-ink">
                                            {s.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                        <ThemeToggle />
                        <a
                            href={person.resume}
                            download="Abdullah_Al_Fahad_Resume.pdf"
                            className="ml-2 hidden items-center gap-1.5 rounded-full bg-ed-ink px-4 py-2 text-[13px] font-medium text-ed-paper transition-opacity hover:opacity-85 sm:inline-flex"
                        >
                            <Icon path={mdiTrayArrowDown} className="h-3.5 w-3.5" />
                            Résumé
                        </a>
                    </div>
                </div>
            </header>

            <main id="main" className={wrap}>
                {/* ── Hero ── */}
                <section id="top" aria-labelledby="hero-title" className="scroll-mt-20 pt-14 sm:pt-20 lg:pt-24">
                    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-center lg:gap-16">
                        <div>
                            <p className="ed-rise inline-flex items-center gap-2 rounded-full border border-ed-line bg-ed-surface px-3 py-1.5 text-[13px] text-ed-ink-2">
                                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-ed-accent" />
                                {person.title}
                            </p>
                            <h1
                                id="hero-title"
                                style={delay(80)}
                                className={`ed-rise mt-7 ${headline} text-balance text-[38px] leading-[1.08] tracking-[-0.02em] sm:text-[50px] sm:leading-[1.05] lg:text-[54px]`}
                            >
                                I build AI products on web and mobile,{" "}
                                <span className="text-ed-muted">from the prompt box to the billing page.</span>
                            </h1>
                            <p style={delay(160)} className="ed-rise mt-7 max-w-[580px] text-[17px] leading-[1.7] text-ed-ink-2">
                                I&apos;m a senior engineer at IDEEZA, where I build an agentic AI platform that turns product
                                ideas into hardware designs. Before that: WebRTC, Web3 and accessibility work for teams in
                                Japan, the US and Bangladesh. I work agent-first with Claude Code and Cursor, backed by tests.
                            </p>
                            <div style={delay(240)} className="ed-rise mt-9 flex flex-wrap items-center gap-3">
                                <a href={`mailto:${person.email}`} className={buttonPrimary}>
                                    <Icon path={mdiEmailOutline} />
                                    Email me
                                </a>
                                <a href={person.resume} download="Abdullah_Al_Fahad_Resume.pdf" className={buttonSecondary}>
                                    <Icon path={mdiTrayArrowDown} />
                                    Download résumé
                                </a>
                            </div>
                        </div>

                        {/* At-a-glance card: the facts a recruiter scans for. */}
                        <aside aria-label="Profile" style={delay(200)} className={`ed-rise ${card} max-w-[520px] p-6 shadow-[0_1px_2px_rgb(0_0_0/0.04)] lg:max-w-none`}>
                            <div className="flex items-center gap-4">
                                <Image
                                    src={avatar}
                                    alt={`Portrait of ${person.name}`}
                                    width={56}
                                    height={56}
                                    priority
                                    className="h-14 w-14 rounded-full object-cover ring-1 ring-ed-line"
                                />
                                <div>
                                    <p className="text-[15px] font-semibold text-ed-ink">{person.name}</p>
                                    <p className="mt-0.5 text-[13px] text-ed-muted">{person.location}</p>
                                </div>
                            </div>
                            <dl className="mt-5 divide-y divide-ed-line border-y border-ed-line">
                                {profile.map((fact) => (
                                    <div key={fact.label} className="flex items-baseline justify-between gap-4 py-3 text-[14px]">
                                        <dt className="shrink-0 text-ed-muted">{fact.label}</dt>
                                        <dd className="text-right text-ed-ink">{fact.value}</dd>
                                    </div>
                                ))}
                            </dl>
                            <ul className="-mx-2 mt-4 flex items-center">
                                {socials.map((s) => (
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
                        </aside>
                    </div>

                    {/* Label first in the DOM (dt before dd), number shown on top. */}
                    <dl style={delay(320)} className="ed-rise mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-ed-line bg-ed-line sm:mt-20 lg:grid-cols-4">
                        {stats.map((stat) => (
                            <div key={stat.label} className="flex flex-col-reverse justify-end gap-2 bg-ed-surface p-5 sm:p-7">
                                <dt className="text-[13px] leading-snug text-ed-muted">{stat.label}</dt>
                                <dd className={`${headline} text-[30px] leading-none tracking-[-0.02em] sm:text-[36px]`}>{stat.value}</dd>
                            </div>
                        ))}
                    </dl>

                    <div style={delay(400)} className="ed-rise mt-10">
                        <p className="text-[12px] font-medium uppercase tracking-[0.09em] text-ed-muted">Teams and clients I&apos;ve shipped with</p>
                        <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-[15px] font-medium text-ed-ink-2">
                            {teams.map((team) => (
                                <li key={team}>{team}</li>
                            ))}
                        </ul>
                    </div>
                </section>

                {/* ── Work ── */}
                <section id="work" aria-labelledby="work-title" className={section}>
                    <SectionHeader id="work-title" eyebrow="Selected work" title="AI products and tools, shipped to real users." />
                    <div className="mt-12 grid gap-5 md:grid-cols-2">
                        <ProjectCard project={ideeza} wide />
                        <PairedCards>
                            <ProjectCard project={owndesk} />
                            <ProjectCard project={ownspace} />
                        </PairedCards>
                        <ProjectCard project={accessify} wide flip />
                    </div>
                </section>

                {/* ── Approach ── */}
                <section id="approach" aria-labelledby="approach-title" className={section}>
                    <SectionHeader id="approach-title" eyebrow="How I work" title="Fast with AI agents, careful about what ships." />
                    <ul className="mt-12 grid gap-5 sm:grid-cols-2">
                        {principles.map((p) => (
                            <li key={p.title} className={`${card} ed-reveal flex flex-col p-6 sm:p-8`}>
                                <span className="grid h-10 w-10 place-items-center rounded-xl bg-ed-accent/10 text-ed-accent">
                                    <Icon path={p.icon} className="h-5 w-5" />
                                </span>
                                <h3 className={`mt-6 ${headline} text-[19px] leading-snug tracking-[-0.01em]`}>{p.title}</h3>
                                <p className="mt-2.5 text-[15px] leading-[1.65] text-ed-ink-2">{p.text}</p>
                                <div className="mt-auto pt-6">
                                    <p className="flex gap-2 border-t border-ed-line pt-4 text-[13px] leading-snug text-ed-muted">
                                        <Icon path={mdiCheck} className="mt-px h-4 w-4 shrink-0 text-ed-accent" />
                                        {p.proof}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* ── Experience ── */}
                <section id="experience" aria-labelledby="experience-title" className={section}>
                    <SectionHeader
                        id="experience-title"
                        eyebrow="Experience"
                        title="8+ years shipping for teams in Japan, the US and Bangladesh."
                        aside="2017 – now"
                    />
                    <ol className={`${card} mt-12 divide-y divide-ed-line`}>
                        {jobs.map((job) => (
                            <JobRow key={job.company} job={job} />
                        ))}
                    </ol>
                </section>

                {/* ── Stack ── */}
                <section id="stack" aria-labelledby="stack-title" className={section}>
                    <SectionHeader id="stack-title" eyebrow="Stack" title="What I build with." />
                    <dl className={`${card} mt-12 divide-y divide-ed-line`}>
                        {stack.map((group) => (
                            <div key={group.group} className={`ed-reveal grid gap-3 px-6 py-5 sm:px-8 sm:py-6 ${rail}`}>
                                <dt className="text-[15px] font-medium text-ed-ink md:pt-0.5">{group.group}</dt>
                                <dd><Chips items={group.items} /></dd>
                            </div>
                        ))}
                    </dl>
                </section>

                {/* ── Open source ── */}
                <section id="open-source" aria-labelledby="open-source-title" className={section}>
                    <SectionHeader
                        id="open-source-title"
                        eyebrow="Open source"
                        title="Packages developers install, 9,000+ downloads so far."
                        aside="on npm"
                    />
                    <ul className="mt-12 grid gap-5 md:grid-cols-3">
                        {packages.map((pkg) => (
                            <li key={pkg.name} className={`${card} ed-reveal flex flex-col p-6`}>
                                {pkg.downloads && (
                                    <p className="flex items-baseline gap-2">
                                        <span className={`${headline} text-[30px] leading-none tracking-[-0.02em]`}>{pkg.downloads}</span>
                                        <span className="text-[13px] text-ed-muted">downloads</span>
                                    </p>
                                )}
                                <h3 className="mt-6 break-words text-[15px] font-semibold tracking-tight text-ed-ink">
                                    <PackageName name={pkg.name} />
                                </h3>
                                <p className="mt-2 text-[14px] leading-[1.65] text-ed-ink-2">{pkg.text}</p>
                                <ul className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-5 text-sm">
                                    {pkg.links.map((link) => (
                                        <li key={link.label}><ArrowLink link={link} /></li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* ── Writing ── */}
                <section id="writing" aria-labelledby="writing-title" className={section}>
                    <SectionHeader id="writing-title" eyebrow="Writing" title="Notes from the work." aside="on Medium" />
                    <ul className={`${card} mt-12 divide-y divide-ed-line`}>
                        {posts.map((post) => (
                            <li key={post.url} className="ed-reveal">
                                <a href={post.url} {...external} className="group/post flex items-baseline gap-5 px-6 py-5 sm:gap-8 sm:px-8">
                                    <span className="w-10 shrink-0 text-sm tabular-nums text-ed-muted">{post.year}</span>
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
                    <div
                        className={`${card} ed-reveal px-6 py-14 text-center sm:px-12 sm:py-20`}
                        style={{ backgroundImage: "radial-gradient(70% 90% at 50% 0%, rgb(var(--ed-accent) / 0.10), transparent 70%)" }}
                    >
                        <h2 id="contact-title" className={`mx-auto max-w-[720px] ${headline} text-balance text-[34px] leading-[1.1] tracking-[-0.02em] sm:text-[48px] sm:leading-[1.06]`}>
                            Building something with AI?{" "}
                            <span className="text-ed-muted">Let&apos;s talk.</span>
                        </h2>
                        <p className="mx-auto mt-6 max-w-[520px] text-[17px] leading-[1.7] text-ed-ink-2">
                            Email is the best way to reach me. I&apos;m in Dhaka (UTC+6) and have worked with teams in
                            Japan, the US and Bangladesh.
                        </p>
                        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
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
            <footer className="mt-24 border-t border-ed-line sm:mt-32">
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
