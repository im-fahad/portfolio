"use client"
import Image from "next/image";
import Icon from "@mdi/react";
import { mdiChevronDown, mdiEmailOutline, mdiGithub, mdiGitlab, mdiLinkedin, mdiLockOutline, mdiNpm, mdiOpenInNew, mdiSailBoat } from "@mdi/js";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { person, stats } from "@/components/editorial/content";
import CopyEmail from "@/components/editorial/CopyEmail";
import ThemeToggle from "@/components/editorial/ThemeToggle";
import { themeScriptFor } from "@/components/editorial/theme";

// Dark unless the visitor has picked light (on this page or /play).
const themeScript = themeScriptFor("dark");

const mdiMedium =
	"M2.846 6.887c.03-.295-.083-.586-.303-.784l-2.24-2.7v-.403H7.26l5.378 11.795 4.728-11.795H24v.403l-1.917 1.837c-.165.126-.247.333-.213.538v13.498c-.034.204.048.411.213.538l1.871 1.837v.403h-9.412v-.403l1.939-1.882c.19-.19.19-.246.19-.538V8.69l-5.389 13.688h-.728L4.278 8.69v9.174c-.052.386.076.774.347 1.052l2.521 3.058v.404H0v-.404l2.521-3.058c.27-.279.39-.668.325-1.052V6.887z";

// The résumé PDF, exported from /resume-v6; opens in the browser's viewer.
const resumeHref = person.resume;

// Project cards, strongest first. Freelance work goes last: the page shows
// it folded under a toggle, so the main list stays short.
interface Project {
    // Omitted for privately hosted client work: the title then shows a lock.
    href?: string;
    label: string;
    title: string;
    desc: string;
    skills: string[];
    img: string;
    links?: { label: string; url: string }[];
}

const projects: Project[] = [
    {
        href: "https://ideeza.com/",
        label: "IDEEZA",
        title: "IDEEZA Platform",
        desc: "Turns a product idea into a hardware design (circuits, 3D models, and code), shown in an interactive 3D viewer, with the IP secured on-chain. The web app is Next.js, the mobile app React Native.",
        skills: [
            "Next.js",
            "React Native",
            "TypeScript",
            "WebSocket",
            "Three.js",
            "Web3",
        ],
        img: "/images/ideeza.png",
    },
    // Figures as in editorial/content.ts: OwnDesk 0.5.0 has 333 unit
    // tests plus 5 UI tests, all its commits co-authored with Claude
    // Code.
    {
        href: "https://github.com/im-fahad/OwnDesk",
        label: "Open source",
        title: "OwnDesk",
        desc: "Private remote desktop for your own Macs, from another Mac, an Android phone, or an iPhone, with no account, cloud, or open ports. Sessions are end-to-end encrypted over WebRTC: pick any of a Mac's displays, drag windows from a phone, open an SSH terminal, or sync the clipboard. Built agent-first with Claude Code, with 330+ automated tests.",
        skills: ["Swift", "Kotlin", "TypeScript", "WebRTC", "SSH"],
        img: "/images/owndesk.png",
        links: [
            { label: "Download", url: "https://github.com/im-fahad/OwnDesk/releases/latest" },
        ],
    },
    {
        href: "https://github.com/im-fahad/OwnSpace",
        label: "Open source",
        title: "OwnSpace",
        desc: "Free, offline Mac cleaner and file organizer. Smart Scan finds caches, logs, and Xcode and package-manager leftovers, and counts only the space you really get back; everything goes to the Trash first, and History can put it back. It also finds duplicates and files photos by date, source, or the people in them, using Apple's Vision on the Mac.",
        skills: ["Swift", "SwiftUI", "AppKit", "Vision"],
        img: "/images/ownspace.png",
        links: [
            { label: "Download", url: "https://github.com/im-fahad/OwnSpace/releases/latest" },
        ],
    },
    {
        href: "https://crisscrossconnex.co.jp/",
        label: "Revo Interactive · STEAH Inc.",
        title: "CrissCrossConneX",
        desc: "Members-only network for the global trade and logistics industry, with 1,300+ verified members in 120+ countries and a UI in 10 languages. Built features across the React customer and admin apps and the Go GraphQL API: real-time messaging over GraphQL subscriptions, events, news, member invitations, and membership approvals.",
        skills: ["React", "TypeScript", "GraphQL", "WebSocket", "Go", "Chakra UI"],
        img: "/images/crisscrossconnex.png",
    },
    // The ENEOS Dry Ice System is a private client portal; only its
    // sign-in page is public, so it also has no href.
    {
        label: "Revo Interactive · STEAH Inc.",
        title: "ENEOS Dry Ice System",
        desc: "B2B ordering system for ENEOS's dry ice and liquid CO2 business in Japan, covering orders, container pickups, invoices, and delivery slips, with a separate portal for ENEOS staff, buyers, customers, suppliers, and shipping companies. Delivered it in Next.js on a Go GraphQL API, with role-based access and order fulfillment wired to logistics and ERP systems.",
        skills: ["Next.js", "TypeScript", "GraphQL", "Apollo", "Go", "Tailwind CSS"],
        img: "/images/eneos.png",
    },
    // iBOARD (repo: irie-sales-management) sits behind a login, so no href.
    // Its thumbnail is the analytics screen run locally against invented demo data.
    {
        label: "Revo Interactive · STEAH Inc.",
        title: "iBOARD",
        desc: "Sales management system for Irie Co., Ltd. in Japan, from quotes, orders, and purchase orders through invoicing, payments, inventory, and an accounting export, with approvals and per-employee permissions. Built sales analytics dashboards, permission-based screens, and order flows from quotations in Next.js on a Go GraphQL API.",
        skills: ["Next.js", "TypeScript", "GraphQL", "Apollo", "Go", "Chakra UI"],
        img: "/images/iboard.png",
    },
    // Webaccess, Pintoe and Sentinel EP are client projects hosted privately,
    // so they have no href and their titles render without a link.
    {
        label: "UMR Labs",
        title: "Webaccess",
        desc: "Web accessibility service that helps sites meet WCAG and ADA rules in the EU and US. Led it from start to finish through two versions: a vanilla JavaScript plugin that drops into any site, and the Next.js web app and component library on Laravel REST APIs.",
        skills: ["JavaScript", "Next.js", "TypeScript", "Tailwind CSS", "Laravel"],
        img: "/images/webaccess.png",
    },
    {
        label: "UMR Labs",
        title: "Pintoe",
        desc: "Social media platform for web and mobile, with free and premium plans. Led development on both through two versions, and built WebRTC audio and video calls and live streaming from scratch, plus WebSocket chat and PayPal upgrades to premium.",
        skills: ["Next.js", "TypeScript", "Redux", "WebRTC", "WebSocket", "Tailwind CSS"],
        img: "/images/pintoe.png",
    },
    {
        label: "UMR Labs",
        title: "Sentinel EP",
        desc: "On-demand executive protection and security service with web and mobile apps. As lead engineer, guided the team and architected the Vue.js and Tailwind CSS frontend from scratch on a Laravel Blade backend.",
        skills: ["Vue.js", "Vuex", "Tailwind CSS", "Laravel"],
        img: "/images/sentinel.png",
    },
    {
        href: "https://quantibly.com/",
        label: "iQuantile",
        title: "Quantibly",
        desc: "Impact-data platform for nonprofits and NGOs: governance, people, finance, programs, fundraising, and partnerships in one place, with real-time reports for boards and funders. Led the Vue.js rewrite of the web app and built the client admin across the stack, in Nuxt.js and Django.",
        skills: ["Vue.js", "Nuxt.js", "Vuex", "Tailwind CSS", "Django"],
        img: "/images/quantibly.png",
    },
    {
        href: "https://crowdfundly.com/",
        label: "Joules Labs",
        title: "Crowdfundly",
        desc: "Crowdfunding SaaS that lets any organization launch its own branded fundraising platform, with campaigns, team roles, escrow and payouts, and Stripe and PayPal. Worked across the stack: the Nuxt.js app and component library, the SaaS admin in Nuxt.js and Laravel, and the WordPress plugin that turns any site into a fundraising page.",
        skills: ["Nuxt.js", "Vuex", "Tailwind CSS", "Laravel", "WordPress"],
        img: "/images/crowdfundly.png",
    },
    {
        href: "https://tradersconnect.com/",
        label: "Freelance",
        title: "Traders Connect",
        desc: "Copy-trading platform: redesigned the trading dashboard, performance analytics, and broker comparison, wired to real-time account data and trade execution over REST APIs.",
        skills: ["Next.js", "TypeScript", "Tailwind CSS"],
        img: "/images/treders_connect.png",
    },
    {
        href: "https://www.aiornot.com/",
        label: "Freelance",
        title: "AI or NOT",
        desc: "AI-generated content detection SaaS: launched the PayPal premium subscription flow and added CSV report export.",
        skills: [
            "Next.js",
            "TypeScript",
            "AWS Amplify",
            "Tailwind CSS",
        ],
        img: "/images/ai_or_not.png",
    },
    {
        href: "https://floatpic.com/",
        label: "Freelance",
        title: "Floatpic",
        desc: "Built the end-to-end PayPal checkout, from cart to order confirmation, for an online store that sells art printed on glass.",
        skills: ["Next.js", "TypeScript", "AWS Amplify"],
        img: "/images/floatpic.png",
    },
];

const mainProjects = projects.filter((project) => project.label !== "Freelance");
const freelanceProjects = projects.filter((project) => project.label === "Freelance");

// The homepage, shared by "/" and the "/three" prototype.
interface LandingProps {
    // Drawn behind the content and above the page background, e.g. a canvas.
    background?: React.ReactNode;
    // The soft white glow that follows the cursor. Off when the background
    // has its own cursor effect, so the page keeps a single one.
    spotlight?: boolean;
    // Always dark, with no theme switch: for a background drawn for a dark page.
    forceDark?: boolean;
}

export default function Landing({ background, spotlight = true, forceDark = false }: Readonly<LandingProps>) {
    const [activeSection, setActiveSection] = useState("about");
    const pointerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const cleanups: (() => void)[] = [];

        // The soft glow follows the cursor.
        const pointer = pointerRef.current;
        if (spotlight && pointer) {
            const paint = (x: number, y: number) => {
                pointer.style.background = `radial-gradient(600px at ${x}px ${y}px, var(--lp-glow), transparent 80%)`;
            };
            const onMove = (e: MouseEvent) => paint(e.pageX, e.pageY);
            paint(50, 50);
            document.addEventListener("mousemove", onMove);
            cleanups.push(() => document.removeEventListener("mousemove", onMove));
        }

        // Highlights the nav item of the section in a band across the upper
        // part of the viewport, the lowest one if two share it. The last
        // section is too short to reach that band, so it takes over once the
        // page is scrolled to the bottom.
        const sections = Array.from(document.querySelectorAll("section[id]"));
        const inBand = new Set<string>();
        const update = () => {
            const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
            const current = atBottom
                ? sections[sections.length - 1]
                : [...sections].reverse().find((section) => inBand.has(section.id));
            if (current) setActiveSection(current.id);
        };
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) inBand.add(entry.target.id);
                    else inBand.delete(entry.target.id);
                });
                update();
            },
            { root: null, rootMargin: "-20% 0px -60% 0px", threshold: 0 },
        );
        sections.forEach((section) => observer.observe(section));
        window.addEventListener("scroll", update, { passive: true });
        cleanups.push(() => {
            observer.disconnect();
            window.removeEventListener("scroll", update);
        });

        return () => cleanups.forEach((cleanup) => cleanup());
    }, [spotlight]);

    // Smoothly scrolls to a section, with a small top offset so the heading
    // isn't flush against the viewport edge.
    const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
        e.preventDefault();
        const target = document.getElementById(id);
        if (!target) return;
        const top = target.getBoundingClientRect().top + window.scrollY - 24;
        window.scrollTo({ top, behavior: "smooth" });
        setActiveSection(id);
    };

    // ─── Palette ──────────────────────────────────────────────────────────────
    // lp-* colors follow the theme (tailwind.css): matte black and soft whites
    // in dark, warm paper and near-blacks in light.
    const skillsWrap = "mt-2 flex flex-wrap";
    const skillItem = "mr-1.5 mt-2";
    const skillPill = "flex items-center rounded-full px-3 py-1 text-xs font-medium leading-5 bg-lp-ink-1/5 text-lp-ink-3 ring-1 ring-inset ring-lp-ink-1/10";
    const skillPillExt = "flex items-center rounded-full px-3 py-1 text-xs font-medium leading-5 bg-lp-ink-1/[0.03] text-lp-ink-3 ring-1 ring-inset ring-lp-ink-1/5";

    const expExt = "absolute -inset-x-4 -inset-y-4 z-0 hidden rounded-md transition motion-reduce:transition-none lg:-inset-x-6 lg:block lg:group-hover:bg-lp-ink-1/[0.04] lg:group-hover:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] lg:group-hover:drop-shadow-lg";
    const projectExt = "absolute -inset-x-4 -inset-y-4 z-0 hidden rounded-md transition motion-reduce:transition-none lg:-inset-x-6 lg:block lg:group-hover:bg-lp-ink-1/[0.04] lg:group-hover:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] lg:group-hover:drop-shadow-lg";
    const linkTitle = "inline-flex items-baseline font-medium leading-tight text-lp-ink-1 hover:text-lp-strong focus-visible:text-lp-strong text-base";
    const linkIcon = "inline-block h-4 w-4 shrink-0 transition-transform group-hover/link:-translate-y-1 group-hover/link:translate-x-1 group-focus-visible/link:-translate-y-1 group-focus-visible/link:translate-x-1 motion-reduce:transition-none ml-1 translate-y-px mb-1";
    const itemDesc = "mt-2 text-sm leading-normal text-lp-ink-3";
    const sectionTitle = "text-sm font-bold uppercase tracking-widest text-lp-ink-2";
    // Below lg the bar spans the viewport whatever the container's width: the
    // negative margin reaches the screen edges, the padding brings the heading
    // back in line with the content.
    // Floating options: a glass drawer docked to the right edge of the screen,
    // sliding in from outside on load. Hovering pulls it out to show labels.
    // Centered on the edge from 1400px, where the gutter beside the text is
    // wide enough; below that just above the accessibility button, which is
    // smaller on phones (tailwind.css). The panel runs 16px past the edge
    // (-mr-4) so its springy entrance never shows a gap.
    const dockWrap = "fixed bottom-16 right-0 z-40 sm:bottom-20 min-[1400px]:bottom-auto min-[1400px]:top-1/2 min-[1400px]:-translate-y-1/2";
    const dockPanel = "lp-dock-in group/dock relative -mr-4 flex flex-col items-stretch gap-0.5 rounded-l-xl border-y border-l border-[color:var(--lp-dock-border)] bg-[var(--lp-dock-bg)] py-1 pl-2 pr-[18px] shadow-[var(--lp-dock-shadow)] backdrop-blur-md";
    const dockGrip = "absolute left-[3px] top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-lp-ink-1/20 transition-opacity duration-300 group-hover/dock:opacity-0";
    const dockDivider = "mx-1.5 h-px bg-lp-ink-1/10";
    // Icon on the right, label growing out to its left.
    const dockButton = "flex h-8 flex-row-reverse items-center justify-start rounded-lg px-2 text-lp-ink-2 transition duration-200 hover:bg-lp-ink-1/10 hover:text-lp-strong active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-ink-1/40 [&_svg]:h-[15px] [&_svg]:w-[15px] [&_svg]:shrink-0";
    // Shown while the drawer is pulled out: on hover where there is a mouse
    // (a tap on a phone just acts), or while a button has keyboard focus.
    const dockLabel = "max-w-0 overflow-hidden whitespace-nowrap text-xs font-medium opacity-0 transition-all duration-300 ease-out motion-reduce:transition-none [@media(hover:hover)]:group-hover/dock:max-w-[12rem] [@media(hover:hover)]:group-hover/dock:pr-2 [@media(hover:hover)]:group-hover/dock:opacity-100 group-has-[:focus-visible]/dock:max-w-[12rem] group-has-[:focus-visible]/dock:pr-2 group-has-[:focus-visible]/dock:opacity-100";
    const stickyBar = "sticky top-0 z-20 mx-[calc(50%-50vw)] mb-4 w-screen bg-lp-bg/80 px-[calc(50vw-50%)] py-5 backdrop-blur lg:relative lg:top-auto lg:mx-auto lg:w-full lg:px-0 lg:py-0 lg:mb-9 lg:bg-transparent lg:backdrop-blur-none";

    // Hero skill pills, in the order of resume v6: core stack first, then the
    // supporting stack in the fainter pill.
    const primarySkills = [
        "TypeScript", "React", "Next.js", "React Native", "Expo", "Agentic AI",
        "Claude Code", "Cursor", "WebSocket", "Node.js", "Tailwind CSS",
    ];
    const secondarySkills = ["Vue.js", "Nuxt.js", "WebRTC", "Swift", "Kotlin"];

    // One project card, for both the main list and the freelance list.
    const renderProject = (project: Project) => (
		<li
			key={project.title}
			className="mb-12"
		>
			<div className="group relative grid gap-4 pb-1 transition-all sm:grid-cols-8 sm:gap-8 md:gap-4 lg:hover:!opacity-100 lg:group-hover/list:opacity-50">
				<div className={projectExt} />
				<div className="z-10 sm:order-2 sm:col-span-6">
					<p className="mb-1 text-xs font-semibold uppercase tracking-wide text-lp-muted">
						{project.label}
					</p>
					<h3>
						{project.href ? (
							<Link
								className={`${linkTitle} group/link`}
								href={project.href}
								target="_blank"
								rel="noreferrer noopener"
								aria-label={`${project.title} (opens in a new tab)`}
							>
								<span className="absolute -inset-x-4 -inset-y-2.5 hidden rounded md:-inset-x-6 md:-inset-y-4 lg:block" />
								<span>
									{project.title}
									<span className="inline-block">
										<Icon
											path={mdiOpenInNew}
											className={linkIcon}
										/>
									</span>
								</span>
							</Link>
						) : (
							<span className="inline-flex items-baseline font-medium leading-tight text-lp-ink-1 text-base">
								{project.title}
								<span className="inline-block" title="Client project, privately hosted">
									<Icon
										path={mdiLockOutline}
										className="ml-1.5 inline-block h-3.5 w-3.5 shrink-0 translate-y-px text-lp-muted"
									/>
								</span>
								<span className="sr-only"> (client project, privately hosted)</span>
							</span>
						)}
					</h3>
					<p className={itemDesc}>{project.desc}</p>
					{project.links && <ExtraLinks links={project.links} />}

					<ul
						className={skillsWrap}
						aria-label="Technologies used"
					>
						{project.skills.map((s) => (
							<li
								key={s}
								className={skillItem}
							>
								<div className={skillPill}>{s}</div>
							</li>
						))}
					</ul>
				</div>
				<Image
					alt={`${project.title} project preview`}
					loading="lazy"
					width="200"
					height="48"
					decoding="async"
					className="rounded border border-lp-ink-1/10 transition group-hover:border-lp-ink-1/25 sm:order-1 sm:col-span-2 sm:translate-y-1 !h-auto aspect-[16/12] object-cover object-left-top"
					src={project.img}
				/>
			</div>
		</li>
    );

    return (
		<main className={`lp ${forceDark ? "lp-dark" : ""} relative w-full h-full min-h-screen overflow-x-clip bg-lp-bg text-lp-ink-3`}>
			{/* Sets the theme before first paint: dark unless the visitor chose light. */}
			{!forceDark && <script dangerouslySetInnerHTML={{ __html: themeScript }} />}
			{spotlight && (
				<div
					ref={pointerRef}
					className="pointer-events-none fixed inset-0 z-30 transition duration-300 lg:absolute"
				/>
			)}
			{background}
			{/* Positioned so it paints above the background. */}
			<div className="relative container mx-auto px-10 h-full lg:flex lg:justify-between lg:gap-4 z-20">
				<div
					id="intro"
					className="lg:sticky lg:top-0 lg:flex lg:max-h-screen lg:w-1/2 lg:flex-col lg:justify-between pt-10 lg:!py-24"
				>
					<div>
						<h1 className="text-4xl font-bold tracking-tight text-lp-strong sm:text-5xl">
							<Link href="/">Abdullah Al Fahad</Link>
						</h1>
						<h2 className="mt-3 text-lg font-medium tracking-tight text-lp-ink-2 sm:text-xl">
							Senior Software Engineer, AI Products
						</h2>
						<p className="mt-4 max-w-md leading-normal text-lp-ink-3">
							8+ years shipping production web and mobile apps, now building AI
							products. I work agent-first with Claude Code and Cursor, backed by
							tests.
						</p>

						<ul
							className={`${skillsWrap} max-w-lg`}
							aria-label="Technologies used"
						>
							{primarySkills.map((s) => (
								<li key={s} className={skillItem}>
									<div className={skillPill}>{s}</div>
								</li>
							))}
							{secondarySkills.map((s) => (
								<li key={s} className={skillItem}>
									<div className={skillPillExt}>{s}</div>
								</li>
							))}
						</ul>
						<Link
							className="inline-flex items-baseline leading-tight text-lp-ink-3 hover:text-lp-strong focus-visible:text-lp-strong font-semibold text-base group/link mt-8"
							href={resumeHref}
							target="_blank"
							aria-label="View Full Resume (PDF, opens in a new tab)"
						>
							<span>
								<span className="inline-block">
									View Full Resume
									<Icon
										path={mdiOpenInNew}
										className="inline-block h-4 w-4 shrink-0 transition-transform group-hover/link:-translate-y-1 group-hover/link:translate-x-1 group-focus-visible/link:-translate-y-1 group-focus-visible/link:translate-x-1 motion-reduce:transition-none ml-1 translate-y-px mb-1"
									/>
								</span>
							</span>
						</Link>
						<nav
							className="hidden lg:block"
							aria-label="In-page jump links"
						>
							<ul className="mt-16 w-max">
								{[
									{ id: "about", label: "About" },
									{ id: "experience", label: "Experience" },
									{ id: "projects", label: "Projects" },
									{ id: "writing", label: "Writing" },
									{ id: "opensource", label: "Open Source" },
									{ id: "contact", label: "Contact" },
								].map(({ id, label }) => {
									const isActive = activeSection === id;
									return (
										<li key={id}>
											<Link
												className="flex items-center py-3 group"
												href={`#${id}`}
												onClick={(e) => handleNavClick(e, id)}
											>
												<span
													className={`mr-4 h-px transition-all group-hover:w-16 group-hover:bg-lp-ink-1 group-focus-visible:w-16 group-focus-visible:bg-lp-ink-1 motion-reduce:transition-none ${isActive ? "w-16 bg-lp-ink-1" : "w-8 bg-lp-rule"}`}
												/>
												<span
													className={`text-xs font-bold uppercase tracking-widest group-hover:text-lp-ink-1 group-focus-visible:text-lp-ink-1 ${isActive ? "text-lp-ink-1" : "text-lp-muted"}`}
												>
													{label}
												</span>
											</Link>
										</li>
									);
								})}
							</ul>
						</nav>
					</div>
					<div className="ml-1 mt-8 flex items-center">
						<ul
							className="flex items-center"
							aria-label="Social media"
						>
							<li className="mr-5 text-xs shrink-0">
								<Link
									className="block text-lp-ink-3 hover:text-lp-strong transition-all"
									href="https://github.com/im-fahad"
									target="_blank"
									rel="noreferrer noopener"
									aria-label="GitHub (opens in a new tab)"
									title="GitHub"
								>
									<Icon
										path={mdiGithub}
										size={1}
									/>
								</Link>
							</li>
							<li className="mr-5 text-xs shrink-0">
								<Link
									className="block text-lp-ink-3 hover:text-lp-strong transition-all"
									href="https://gitlab.com/im-fahad"
									target="_blank"
									rel="noreferrer noopener"
									aria-label="GitLab (opens in a new tab)"
									title="GitLab"
								>
									<Icon
										path={mdiGitlab}
										size={1}
									/>
								</Link>
							</li>
							<li className="mr-5 text-xs shrink-0">
								<Link
									className="block text-lp-ink-3 hover:text-lp-strong transition-all"
									href="https://www.linkedin.com/in/im-fahad/"
									target="_blank"
									rel="noreferrer noopener"
									aria-label="LinkedIn (opens in a new tab)"
									title="LinkedIn"
								>
									<Icon
										path={mdiLinkedin}
										size={1}
									/>
								</Link>
							</li>
							<li className="mr-5 text-xs shrink-0">
								<Link
									className="block text-lp-ink-3 hover:text-lp-strong transition-all"
									href="https://www.npmjs.com/~glitchlab"
									target="_blank"
									rel="noreferrer noopener"
									aria-label="NPM (opens in a new tab)"
									title="NPM"
								>
									<Icon
										path={mdiNpm}
										size={1}
									/>
								</Link>
							</li>
							<li className="mr-5 text-xs shrink-0">
								<Link
									className="block text-lp-ink-3 hover:text-lp-strong transition-all"
									href="https://al-fahad.medium.com"
									target="_blank"
									rel="noreferrer noopener"
									aria-label="Medium (opens in a new tab)"
									title="Medium"
								>
									<Icon
										path={mdiMedium}
										size={1}
									/>
								</Link>
							</li>
							<li className="mr-5 text-xs shrink-0">
								<a
									className="block text-lp-ink-3 hover:text-lp-strong transition-all"
									href="mailto:abdullahalfahad.bd@gmail.com"
									aria-label="Email"
									title="Email"
								>
									<Icon
										path={mdiEmailOutline}
										size={1}
									/>
								</a>
							</li>
						</ul>
					</div>
				</div>

				<div
					className="pt-24 lg:w-1/2 lg:py-24"
					id="content"
				>
					<section
						id="about"
						className="mb-16 scroll-mt-16 md:mb-24 lg:mb-36 lg:scroll-mt-24"
						aria-label="About me"
					>
						<div className={stickyBar}>
							<h2 className={sectionTitle}>About</h2>
						</div>
						<div className="z-10 sm:col-span-6">
							<p className="mb-4 text-lp-ink-2">
								Right now I build the user-facing side of IDEEZA, an agentic AI
								platform that turns product ideas into hardware designs:
								prompt-to-build flows on web (Next.js) and mobile (React Native), live
								AI job progress over WebSockets, an AI copilot, and usage-based credit
								billing.
								<br />
								<br />
								On my own time I build native apps the same agent-first way, in Swift
								and Kotlin: OwnDesk, a private remote desktop for Macs, and OwnSpace,
								a Mac cleaner and file organizer.
								<br />
								<br />
								Before AI, I built WebRTC calling and live streaming, Web3 wallet
								flows, and WCAG accessibility tooling for teams in Japan, the US, and
								Bangladesh. I&apos;ve led a SaaS rewrite through launch and mentored
								junior engineers, and I own features end to end, with hands-on
								backend experience in Node.js, Laravel, and Django.
							</p>
							{/* The same figures as /play (editorial/content.ts), from resume v6. */}
							<dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-lp-ink-1/10 pt-8 sm:grid-cols-4">
								{stats.map((stat) => (
									<div key={stat.label} className="flex flex-col-reverse justify-end">
										<dt className="mt-1 text-xs leading-snug text-lp-muted">{stat.label}</dt>
										<dd className="text-2xl font-semibold tracking-tight text-lp-strong">{stat.value}</dd>
									</div>
								))}
							</dl>
						</div>
					</section>

					<section
						id="experience"
						className="mb-16 scroll-mt-16 md:mb-24 lg:mb-36 lg:scroll-mt-24"
						aria-label="Work experience"
					>
						<div className={stickyBar}>
							<h2 className={sectionTitle}>Experience</h2>
						</div>
						<div>
							<ol className="group/list">
								{[
									{
										href: "https://ideeza.com/",
										company: "IDEEZA",
										role: "Senior Software Engineer",
										duration: "2025 – present",
										desc: "Web and mobile apps for an agentic AI platform with 10,000+ active users. Built the prompt-to-build flow in six languages, real-time AI job tracking over WebSockets (live progress, cancel and refund, resume after reload), the mobile AI Copilot with voice input, usage-based credit billing, AI video generation with HLS playback, and WalletConnect with an NFT marketplace. Works agent-first with Claude Code (1,200+ co-authored commits since May 2026), backed by 900+ mobile Jest tests.",
										skills: [
											"Next.js",
											"React Native",
											"Expo",
											"TypeScript",
											"WebSocket",
											"Three.js",
											"Tailwind CSS",
											"Jest",
											"Vitest",
											"Web3",
										],
									},
									{
										href: "https://revo-interactive.com/",
										company: "Revo Interactive",
										role: "Senior Software Engineer",
										duration: "2024 – 2025",
										desc: "Client work for STEAH Inc. (Japan): web apps for Japanese companies on Go GraphQL APIs. ENEOS Dry Ice System: built B2B ordering for dry ice and liquid CO2 (orders, container pickups, invoices, delivery slips), with role-based portals for staff, buyers, customers, suppliers, and shippers, wired to logistics and ERP. CrissCrossConneX: built real-time messaging over GraphQL subscriptions, events, and membership approvals for a members-only trade and logistics network with 1,300+ members in 120+ countries. iBOARD: built sales analytics dashboards, permission-based views, and quote-to-order flows for Irie Co., Ltd.",
										skills: [
											"Next.js",
											"React",
											"TypeScript",
											"GraphQL",
											"Apollo",
											"Go",
											"Chakra UI",
											"Tailwind CSS",
										],
									},
									{
										href: "https://umrlabs.com/",
										company: "UMR Labs",
										role: "Senior Software Engineer",
										duration: "2023 – 2024",
										desc: "Webaccess: led the WCAG/ADA accessibility service through two versions, first a vanilla JavaScript plugin that drops into any site, then the Next.js web app and component library on Laravel REST APIs. Pintoe: led web and mobile through two versions, and built WebRTC calls and live streaming from scratch, plus WebSocket chat. Sentinel EP: as lead engineer, guided the team and architected the Vue.js and Tailwind CSS frontend on a Laravel Blade backend.",
										skills: [
											"Next.js",
											"TypeScript",
											"Vue.js",
											"Vuex",
											"Redux",
											"WebRTC",
											"WebSocket",
											"Tailwind CSS",
											"Laravel",
										],
									},
									{
										href: "https://www.iquantile.com/",
										company: "iQuantile",
										role: "Software Engineer",
										duration: "2022 – 2023",
										desc: "Led the end-to-end Vue.js rewrite of Quantibly, a SaaS platform for 100+ non-profit clients, through launch. Mentored 5+ junior engineers through code reviews, pair programming, and architecture decisions, and built the client admin across the stack in Nuxt.js and Django, with fundraising, reporting, and donor modules.",
										skills: ["Vue.js", "Nuxt.js", "Vuex", "Tailwind CSS", "Django"],
									},
									{
										href: "https://www.jouleslabs.com/",
										company: "Joules Labs",
										role: "Software Developer",
										duration: "2018 – 2022",
										desc: "Built Crowdfundly, a multi-tenant crowdfunding SaaS in Nuxt.js serving 10,000+ active clients, including the admin panel and a reusable component library, on Laravel REST APIs. Shipped a companion WordPress plugin with the plugin team, extending the SaaS to 1,000+ WordPress sites.",
										skills: [
											"Nuxt.js",
											"Vuex",
											"Tailwind CSS",
											"Laravel",
											"WordPress",
										],
									},
									{
										href: "https://www.kodeeo.com/",
										company: "Kodeeo",
										role: "Web Developer",
										duration: "2017 – 2018",
										desc: "Coded client marketing and product pages with HTML, SCSS, and JavaScript, integrating PHP/Laravel REST APIs.",
										skills: [
											"JavaScript",
											"Vue.js",
											"SCSS",
											"Bootstrap",
											"Laravel",
										],
									},
								].map((exp) => (
									<li
										key={exp.company}
										className="mb-12"
									>
										<div className="group relative grid pb-1 transition-all sm:grid-cols-8 sm:gap-8 md:gap-4 lg:hover:!opacity-100 lg:group-hover/list:opacity-50">
											<div className={expExt} />
											<header
												className="z-10 mb-2 mt-1 text-xs font-semibold uppercase tracking-wide text-lp-muted sm:col-span-2"
												aria-label={exp.duration}
											>
												{exp.duration}
											</header>
											<div className="z-10 sm:col-span-6">
												<h3 className="font-medium leading-snug text-lp-ink-2">
													<span className="block">
														<Link
															className={`${linkTitle} group/link`}
															href={exp.href}
															target="_blank"
															rel="noreferrer noopener"
															aria-label={`${exp.role} at ${exp.company} (opens in a new tab)`}
														>
															<span className="absolute -inset-x-4 -inset-y-2.5 hidden rounded md:-inset-x-6 md:-inset-y-4 lg:block"></span>
															<span>
																{exp.company}
																<span className="inline-block">
																	<Icon
																		path={mdiOpenInNew}
																		className={linkIcon}
																	/>
																</span>
															</span>
														</Link>
													</span>
													<span
														className="block text-lp-ink-3"
														aria-hidden="true"
													>
														{exp.role}
													</span>
												</h3>
												<p className={itemDesc}>{exp.desc}</p>
												<ul
													className={skillsWrap}
													aria-label="Technologies used"
												>
													{exp.skills.map((s) => (
														<li
															key={s}
															className={skillItem}
														>
															<div className={skillPill}>{s}</div>
														</li>
													))}
												</ul>
											</div>
										</div>
									</li>
								))}
							</ol>
						</div>
					</section>

					<section
						id="projects"
						className="mb-16 scroll-mt-16 md:mb-24 lg:mb-36 lg:scroll-mt-24"
						aria-label="Selected projects"
					>
						<div className={stickyBar}>
							<h2 className={sectionTitle}>Projects</h2>
						</div>
						<div>
							<ul className="group/list">
								{mainProjects.map(renderProject)}
							</ul>
							<details className="group/more">
								<summary className="inline-flex cursor-pointer list-none items-center gap-1 text-base font-semibold leading-tight text-lp-ink-3 hover:text-lp-strong focus-visible:text-lp-strong [&::-webkit-details-marker]:hidden">
									<span className="group-open/more:hidden">More freelance projects ({freelanceProjects.length})</span>
									<span className="hidden group-open/more:inline">Hide freelance projects</span>
									<Icon path={mdiChevronDown} className="h-4 w-4 shrink-0 transition-transform motion-reduce:transition-none group-open/more:rotate-180" />
								</summary>
								<ul className="group/list mt-12">
									{freelanceProjects.map(renderProject)}
								</ul>
							</details>
						</div>
					</section>

					<section
						id="writing"
						className="mb-16 scroll-mt-16 md:mb-24 lg:mb-36 lg:scroll-mt-24"
						aria-label="Blog posts"
					>
						<div className={stickyBar}>
							<h2 className={sectionTitle}>Writing</h2>
						</div>
						<div>
							<ul className="group/list">
								{[
									{
										year: "2026",
										href: "https://al-fahad.medium.com/i-built-a-remote-desktop-for-my-macs-with-no-account-no-cloud-and-no-open-ports-fc4d43b020d2",
										title: "I built a remote desktop for my Macs with no account, no cloud and no open ports",
										img: "/images/owndesk.png",
									},
									{
										year: "2026",
										href: "https://al-fahad.medium.com/accessify-a-free-open-source-accessibility-widget-for-the-modern-web-960e52d4bdae",
										title: "Accessify — a free, open-source accessibility widget for the modern web",
										img: "/images/accessify.png",
									},
									{
										year: "2026",
										href: "https://al-fahad.medium.com/i-shipped-a-video-player-to-npm-twice-5bf8b580a0a0",
										title: "I shipped a video player to npm twice",
										img: "/images/video-player.png",
									},
									{
										year: "2024",
										href: "https://al-fahad.medium.com/implementing-user-authentication-in-next-js-14-using-authjs-credentials-rest-api-f77c9547938e",
										title: "Implementing user authentication in Next.js 14 using Auth.js credentials & REST API",
										img: "/images/authjs-md.png",
									},
								].map((post) => (
									<li
										key={post.title}
										className="mb-12"
									>
										<div className="group relative grid gap-4 pb-1 transition-all sm:grid-cols-8 sm:gap-8 md:gap-4 lg:hover:!opacity-100 lg:group-hover/list:opacity-50">
											<div className={expExt} />
											<Image
												alt={post.title}
												loading="lazy"
												width="200"
												height="48"
												decoding="async"
												className="z-10 col-span-2 rounded border border-lp-ink-1/10 transition group-hover:border-lp-ink-1/25 sm:col-span-2 !h-auto aspect-[16/8] object-cover object-left-top"
												src={post.img}
											/>
											<div className="z-10 col-span-6">
												<p className="-mt-1 text-sm font-semibold leading-6 text-lp-ink-3">
													{post.year}
												</p>
												<h3 className="-mt-1">
													<Link
														className={`${linkTitle} group/link`}
														href={post.href}
														target="_blank"
														rel="noreferrer noopener"
														aria-label={`${post.title} (opens in a new tab)`}
													>
														<span className="absolute -inset-x-4 -inset-y-2.5 hidden rounded md:-inset-x-6 md:-inset-y-4 lg:block" />
														<span>
															{post.title}
															<span className="inline-block">
																<Icon
																	path={mdiOpenInNew}
																	className={linkIcon}
																/>
															</span>
														</span>
													</Link>
												</h3>
											</div>
										</div>
									</li>
								))}
							</ul>
						</div>
					</section>

					<section
						id="opensource"
						className="mb-16 scroll-mt-16 md:mb-24 lg:mb-36 lg:scroll-mt-24"
						aria-label="Open source projects"
					>
						<div className={stickyBar}>
							<h2 className={sectionTitle}>Open Source</h2>
						</div>
						<div>
							<ul className="group/list">
								{/* Download figures are all-time npm totals from resume v6 (checked Dec 2026),
								    rounded down so they stay true as the counts grow. OwnDesk and OwnSpace
								    are in Projects. */}
								{[
									{
										year: "2026",
										href: "https://www.npmjs.com/package/@glitchlab/accessify",
										title: "@glitchlab/accessify",
										desc: "MIT-licensed accessibility widget with font sizing, color modes, dyslexia aids, keyboard navigation, and a built-in WCAG scanner. It runs on this page: open it from the button in the corner. 4,300+ downloads on npm.",
										img: "/images/accessify-npm.png",
										links: [
											{ label: "Live demo", url: "https://accessify-playground.vercel.app/" },
											{ label: "Article", url: "https://al-fahad.medium.com/accessify-a-free-open-source-accessibility-widget-for-the-modern-web-960e52d4bdae" },
										],
									},
									{
										year: "2026",
										href: "https://www.npmjs.com/package/@glitchlab/react-video-player",
										title: "@glitchlab/react-video-player",
										desc: "Lightweight HLS video player for React (~17 KB gzipped) with quality switching, captions, chapters, and thumbnail seek previews. 2,800+ downloads on npm.",
										img: "/images/react-video-player-npm.png",
										links: [{ label: "Live demo", url: "https://video-player-playgraound.vercel.app/" }],
									},
									{
										year: "2026",
										href: "https://www.npmjs.com/package/@glitchlab/vue-video-player",
										title: "@glitchlab/vue-video-player",
										desc: "Vue 3 port of the player with the same API, built on the Composition API. 1,900+ downloads on npm.",
										img: "/images/vue-video-player-npm.png",
										links: [{ label: "Live demo", url: "https://video-player-playgraound.vercel.app/" }],
									},
								].map((pkg) => (
									<li
										key={pkg.title}
										className="mb-12"
									>
										<div className="group relative grid gap-4 pb-1 transition-all sm:grid-cols-8 sm:gap-8 md:gap-4 lg:hover:!opacity-100 lg:group-hover/list:opacity-50">
											<div className={projectExt} />
											<Image
												alt={pkg.title}
												loading="lazy"
												width="200"
												height="48"
												decoding="async"
												className="z-10 col-span-2 rounded border border-lp-ink-1/10 transition group-hover:border-lp-ink-1/25 sm:col-span-2 !h-auto aspect-[16/8] object-cover object-left-top"
												src={pkg.img}
											/>
											<div className="z-10 col-span-6">
												<p className="-mt-1 text-sm font-semibold leading-6 text-lp-ink-3">
													{pkg.year}
												</p>
												<h3 className="-mt-1">
													<Link
														className={`${linkTitle} group/link`}
														href={pkg.href}
														target="_blank"
														rel="noreferrer noopener"
														aria-label={`${pkg.title} (opens in a new tab)`}
													>
														<span className="absolute -inset-x-4 -inset-y-2.5 hidden rounded md:-inset-x-6 md:-inset-y-4 lg:block" />
														<span>
															{pkg.title}
															<span className="inline-block">
																<Icon
																	path={mdiOpenInNew}
																	className={linkIcon}
																/>
															</span>
														</span>
													</Link>
												</h3>
												<p className={itemDesc}>{pkg.desc}</p>
												<ExtraLinks links={pkg.links} />
											</div>
										</div>
									</li>
								))}
							</ul>
						</div>
					</section>

					<section
						id="contact"
						className="mb-16 scroll-mt-16 md:mb-24 lg:scroll-mt-24"
						aria-labelledby="contact-title"
					>
						<div className={stickyBar}>
							<h2 className={sectionTitle}>Contact</h2>
						</div>
						<p
							id="contact-title"
							className="text-balance text-3xl font-bold leading-tight tracking-tight text-lp-strong sm:text-4xl"
						>
							Building something with AI?{" "}
							<span className="text-lp-faint">Let&apos;s talk.</span>
						</p>
						<p className="mt-4 max-w-lg leading-relaxed text-lp-ink-3">
							Email is the best way to reach me. I&apos;m in Dhaka (UTC+6) and have worked
							with teams in Japan, the US, and Bangladesh.
						</p>
						<div className="mt-8 flex flex-wrap items-center gap-3">
							<a
								href={`mailto:${person.email}`}
								className="inline-flex items-center gap-2 rounded-full bg-lp-ink-1 px-5 py-2.5 text-sm font-medium text-lp-bg transition-colors hover:bg-lp-strong"
							>
								<Icon path={mdiEmailOutline} className="h-4 w-4" />
								{person.email}
							</a>
							<CopyEmail
								email={person.email}
								className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-lp-ink-2 ring-1 ring-inset ring-lp-ink-1/15 transition-colors hover:bg-lp-ink-1/5 hover:text-lp-strong hover:ring-lp-ink-1/30"
							/>
						</div>
					</section>

					<footer className="max-w-md pb-16 text-sm text-lp-muted sm:pb-0">
						<p>
							Rather explore?{" "}
							<Link
								className="font-medium text-lp-ink-2 hover:text-lp-strong focus-visible:text-lp-strong"
								href="/play"
							>
								Sail between the islands of this portfolio
							</Link>
							.
						</p>
					</footer>
				</div>
			</div>

			<div className={dockWrap} role="group" aria-label="Page options">
				<div className={dockPanel}>
					<span aria-hidden="true" className={dockGrip} />
					{!forceDark && (
						<>
							<ThemeToggle
								defaultTheme="dark"
								nativeTitle={false}
								className={`lp-spin-on-hover ${dockButton}`}
							>
								<span aria-hidden="true" className={dockLabel}>
									<span className="dark:hidden">Dark mode</span>
									<span className="hidden dark:inline">Light mode</span>
								</span>
							</ThemeToggle>
							<span aria-hidden="true" className={dockDivider} />
						</>
					)}
					<Link
						href="/play"
						aria-label="Play: sail between the islands of this portfolio"
						className={`lp-rock-on-hover ${dockButton}`}
					>
						<Icon path={mdiSailBoat} size={0.625} />
						<span aria-hidden="true" className={dockLabel}>Play: sail the islands</span>
					</Link>
				</div>
			</div>
		</main>
	);
}

// Secondary links on a card, such as a download or a live demo. Raised above
// the title link's overlay, which makes the rest of the card clickable.
function ExtraLinks({ links }: Readonly<{ links: { label: string; url: string }[] }>) {
	return (
		<ul className="relative z-20 mt-2 flex flex-wrap gap-x-5 gap-y-1" aria-label="More links">
			{links.map((link) => (
				<li key={link.label}>
					<Link
						className="group/link inline-flex items-baseline text-sm font-medium text-lp-ink-2 hover:text-lp-strong focus-visible:text-lp-strong"
						href={link.url}
						target="_blank"
						rel="noreferrer noopener"
					>
						{link.label}
						<Icon
							path={mdiOpenInNew}
							className="ml-1 inline-block h-3.5 w-3.5 shrink-0 translate-y-0.5 transition-transform group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5 motion-reduce:transition-none"
						/>
						<span className="sr-only"> (opens in a new tab)</span>
					</Link>
				</li>
			))}
		</ul>
	);
}
