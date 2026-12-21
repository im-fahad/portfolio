// What each island tells you: the cards that open when the boat comes close.
// Plain HTML over the canvas, so the content stays readable, selectable and
// available to screen readers.
import type { ReactNode } from "react";
import Image from "next/image";
import { mdiArrowRight, mdiEmailOutline, mdiTrayArrowDown } from "@mdi/js";

import avatar from "../../../public/images/avatar.jpg";
import CopyEmail from "../editorial/CopyEmail";
import Icon from "../editorial/Icon";
import PackageName from "../editorial/PackageName";
import { ArrowLink, external } from "../editorial/links";
import { jobs, packages, person, posts, socials, stats, type Project } from "../editorial/content";
import { socialIcons } from "../editorial/socialIcons";
import type { Island, IslandId } from "./islands";

const headline = "font-display font-semibold text-ed-ink";
const eyebrow = "text-[11px] font-medium uppercase tracking-[0.1em] text-ed-muted";
const chip = "rounded-full border border-ed-line px-2 py-0.5 text-[11px] text-ed-ink-2";
const buttonPrimary =
    "inline-flex items-center gap-2 rounded-full bg-ed-ink px-4 py-2 text-[13px] font-medium text-ed-paper transition-opacity hover:opacity-85";
const buttonSecondary =
    "inline-flex items-center gap-2 rounded-full border border-ed-line px-4 py-2 text-[13px] font-medium text-ed-ink transition-colors hover:border-ed-ink/30";

function Title({ children }: Readonly<{ children: ReactNode }>) {
    return <h2 className={`mt-2 ${headline} text-balance text-[20px] leading-[1.25] tracking-[-0.01em]`}>{children}</h2>;
}

function Figures({ items }: Readonly<{ items: { value: string; label: string }[] }>) {
    return (
        <dl className={`mt-5 grid gap-3 border-t border-ed-line pt-4 ${items.length === 4 ? "grid-cols-2" : "grid-cols-3"}`}>
            {items.map((m) => (
                <div key={m.label} className="flex flex-col-reverse justify-end gap-1">
                    <dt className="text-[11px] leading-snug text-ed-muted">{m.label}</dt>
                    <dd className={`${headline} text-[20px] leading-none tracking-[-0.01em]`}>{m.value}</dd>
                </div>
            ))}
        </dl>
    );
}

function HomeCard({ onSail }: Readonly<{ onSail: (id: IslandId) => void }>) {
    return (
        <>
            <div className="flex items-center gap-3">
                <Image src={avatar} alt="" width={44} height={44} className="h-11 w-11 rounded-full object-cover ring-1 ring-ed-line" />
                <div>
                    <p className="text-[14px] font-semibold text-ed-ink">{person.name}</p>
                    <p className="text-[12px] text-ed-muted">{person.title}</p>
                </div>
            </div>
            <Title>I build AI products on web and mobile, from the prompt box to the billing page.</Title>
            <p className="mt-3 text-[14px] leading-[1.65] text-ed-ink-2">
                Senior engineer at IDEEZA, building an agentic AI platform that turns product ideas into hardware
                designs. Before that: WebRTC, Web3, and accessibility work for teams in Japan, the US, and Bangladesh.
            </p>
            <Figures items={stats} />
            <div className="mt-5 flex flex-wrap gap-2">
                <button type="button" onClick={() => onSail("ideeza")} className={buttonPrimary}>
                    Sail to my latest work
                    <Icon path={mdiArrowRight} />
                </button>
                <a href={person.resume} download="Abdullah_Al_Fahad_Resume.pdf" className={buttonSecondary}>
                    <Icon path={mdiTrayArrowDown} />
                    Résumé
                </a>
            </div>
        </>
    );
}

function ProjectCard({ project }: Readonly<{ project: Project }>) {
    return (
        <>
            <p className={eyebrow}>{project.meta.replace(/ – /g, "\u00a0\u2060–\u2060\u00a0")}</p>
            <Title>{project.title}</Title>
            <p className="mt-3 text-[14px] leading-[1.65] text-ed-ink-2">{project.summary}</p>
            <Figures items={project.metrics} />
            <ul className="mt-4 flex flex-wrap gap-1.5">
                {project.tech.map((t) => (
                    <li key={t} className={chip}>{t}</li>
                ))}
            </ul>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
                {project.links.map((link) => (
                    <li key={link.url}><ArrowLink link={link} /></li>
                ))}
            </ul>
        </>
    );
}

function ExperienceCard() {
    return (
        <>
            <p className={eyebrow}>Experience · 2017 – now</p>
            <Title>8+ years shipping for teams in Japan, the US, and Bangladesh.</Title>
            <ol className="mt-4 divide-y divide-ed-line border-y border-ed-line">
                {jobs.map((job) => {
                    const first = job.points[0];
                    const line = job.context ?? (typeof first === "string" ? first : `${first.label}: ${first.text}`);
                    return (
                        <li key={job.company} className="py-3">
                            <p className="flex items-baseline justify-between gap-3 text-[13px]">
                                <span className="font-semibold text-ed-ink">
                                    {job.url ? <a href={job.url} {...external} className="hover:text-ed-accent">{job.company}</a> : job.company}
                                    <span className="font-normal text-ed-muted"> · {job.role}</span>
                                </span>
                                {job.period && <span className="shrink-0 tabular-nums text-[12px] text-ed-muted">{job.period}</span>}
                            </p>
                            <p className="mt-1 text-[13px] leading-[1.55] text-ed-ink-2">{line}</p>
                        </li>
                    );
                })}
            </ol>
        </>
    );
}

function HarborCard() {
    return (
        <>
            <p className={eyebrow}>Open source · on npm</p>
            <Title>Packages developers install, 9,000+ downloads so far.</Title>
            <p className="mt-2 text-[13px] text-ed-muted">Each stack of crates on the dock is one package.</p>
            <ul className="mt-4 divide-y divide-ed-line border-y border-ed-line">
                {packages.map((pkg) => (
                    <li key={pkg.name} className="py-3">
                        <p className="flex items-baseline justify-between gap-3">
                            <span className="min-w-0 break-words text-[13px] font-semibold text-ed-ink"><PackageName name={pkg.name} /></span>
                            {pkg.downloads && <span className={`${headline} shrink-0 text-[16px]`}>{pkg.downloads}</span>}
                        </p>
                        <p className="mt-1 text-[13px] leading-[1.55] text-ed-ink-2">{pkg.text}</p>
                        <ul className="mt-2 flex gap-4 text-[12px]">
                            {pkg.links.map((link) => (
                                <li key={link.label}><ArrowLink link={link} /></li>
                            ))}
                        </ul>
                    </li>
                ))}
            </ul>
        </>
    );
}

function ContactCard() {
    return (
        <>
            <p className={eyebrow}>Contact</p>
            <Title>Building something with AI? Let&apos;s talk.</Title>
            <p className="mt-3 text-[14px] leading-[1.65] text-ed-ink-2">
                Email is the best way to reach me. I&apos;m in Dhaka (UTC+6) and have worked with teams in Japan, the
                US, and Bangladesh.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
                <a href={`mailto:${person.email}`} className={buttonPrimary}>
                    <Icon path={mdiEmailOutline} />
                    Email me
                </a>
                <CopyEmail email={person.email} />
            </div>
            <ul className="-ml-2 mt-3 flex">
                {socials.map((s) => (
                    <li key={s.label}>
                        <a href={s.url} {...external} aria-label={s.label} title={s.label} className="grid h-9 w-9 place-items-center rounded-full text-ed-muted transition-colors hover:bg-ed-ink/5 hover:text-ed-ink">
                            <Icon path={socialIcons[s.label]} className="h-[18px] w-[18px]" />
                        </a>
                    </li>
                ))}
            </ul>
            <p className={`mt-4 ${eyebrow}`}>Writing, on Medium</p>
            <ul className="mt-2 space-y-2">
                {posts.map((post) => (
                    <li key={post.url} className="flex gap-3 text-[13px] leading-snug">
                        <span className="w-9 shrink-0 tabular-nums text-ed-muted">{post.year}</span>
                        <a href={post.url} {...external} className="text-ed-ink transition-colors hover:text-ed-accent">{post.title}</a>
                    </li>
                ))}
            </ul>
        </>
    );
}

export function IslandCard({ island, onSail }: Readonly<{ island: Island; onSail: (id: IslandId) => void }>) {
    if (island.project) return <ProjectCard project={island.project} />;
    switch (island.id) {
        case "home":
            return <HomeCard onSail={onSail} />;
        case "lighthouse":
            return <ExperienceCard />;
        case "harbor":
            return <HarborCard />;
        default:
            return <ContactCard />;
    }
}
