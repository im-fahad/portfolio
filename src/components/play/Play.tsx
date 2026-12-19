"use client";

// /play: my portfolio as a small sea of islands. Visitors steer a tugboat
// between them; coming close to an island opens its card. The 3D world
// (world.ts, plain three.js) loads after the page; everything readable here
// is ordinary HTML on top, and the Places list reaches every island without
// steering at all.
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
    mdiBullhornOutline,
    mdiCheck,
    mdiClose,
    mdiEmailOutline,
    mdiMapMarkerOutline,
    mdiViewDashboardOutline,
    mdiVolumeHigh,
    mdiVolumeOff,
} from "@mdi/js";

import avatar from "../../../public/images/avatar.jpg";
import Icon from "../editorial/Icon";
import ThemeToggle from "../editorial/ThemeToggle";
import { person } from "../editorial/content";
import { display, sans } from "../editorial/fonts";
import { IslandCard } from "./Cards";
import { islandById, islands, type IslandId } from "./islands";
import type { World } from "./world";

type Phase = "loading" | "ready" | "playing" | "error";

const iconButton =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-full border border-ed-line bg-ed-surface/90 text-ed-ink-2 shadow-sm backdrop-blur transition-colors hover:text-ed-ink sm:h-10 sm:min-w-10";
const panel = "rounded-2xl border border-ed-line bg-ed-surface/95 shadow-[0_18px_50px_-20px_rgb(0_0_0/0.35)] backdrop-blur-xl";
const keycap = "inline-grid h-6 min-w-6 place-items-center rounded-md border border-ed-line bg-ed-paper px-1.5 text-[11px] font-medium text-ed-ink";

// The minimap's view, in world units around home.
const MAP = 56;

export default function Play() {
    const stage = useRef<HTMLDivElement>(null);
    const world = useRef<World | null>(null);
    const labels = useRef(new Map<IslandId, HTMLElement>());
    const mapBoat = useRef<SVGGElement>(null);
    const startButton = useRef<HTMLButtonElement>(null);

    const [phase, setPhase] = useState<Phase>("loading");
    const [near, setNear] = useState<IslandId | null>(null);
    const [dismissed, setDismissed] = useState(false);
    const [visited, setVisited] = useState<IslandId[]>([]);
    const [sound, setSound] = useState(false);
    const [placesOpen, setPlacesOpen] = useState(false);
    const [moved, setMoved] = useState(false);
    const [touch, setTouch] = useState(false);
    const [complete, setComplete] = useState(false);
    const [announcement, setAnnouncement] = useState("");

    // Build the world once the page is on screen.
    useEffect(() => {
        const container = stage.current;
        if (!container) return;
        const coarse = window.matchMedia("(pointer: coarse)").matches;
        setTouch(coarse);
        if (!document.createElement("canvas").getContext("webgl2")) {
            setPhase("error");
            return;
        }
        let cancelled = false;
        let instance: World | null = null;
        import("./world")
            .then(({ World }) => {
                if (cancelled) return;
                instance = new World({
                    container,
                    avatar: avatar.src,
                    shots: islands.flatMap((i) =>
                        i.project ? [{ name: i.project.name, src: i.project.image.src, width: i.project.image.width, height: i.project.image.height }] : [],
                    ),
                    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
                    coarse,
                    hooks: {
                        onReady: () => setPhase((p) => (p === "loading" ? "ready" : p)),
                        onNear: (id) => {
                            setNear(id);
                            setDismissed(false);
                            if (id) setAnnouncement(`Arrived at ${islandById(id).name}.`);
                        },
                        onVisit: (id) => setVisited((v) => (v.includes(id) ? v : [...v, id])),
                        onMove: () => setMoved(true),
                        onFrame: (x, z, heading) => {
                            const cx = Math.max(-MAP, Math.min(MAP, x));
                            const cz = Math.max(-MAP, Math.min(MAP, z));
                            mapBoat.current?.setAttribute("transform", `translate(${cx.toFixed(1)} ${cz.toFixed(1)}) rotate(${((-heading * 180) / Math.PI).toFixed(1)})`);
                        },
                    },
                });
                labels.current.forEach((el, id) => instance!.setLabel(id, el));
                world.current = instance;
            })
            .catch(() => !cancelled && setPhase("error"));
        return () => {
            cancelled = true;
            instance?.dispose();
            world.current = null;
        };
    }, []);

    // All islands found: confetti, a fanfare and a note.
    useEffect(() => {
        if (visited.length === islands.length && !complete) {
            setComplete(true);
            world.current?.celebrate();
        }
    }, [visited, complete]);

    useEffect(() => {
        if (phase === "ready") startButton.current?.focus();
    }, [phase]);

    useEffect(() => {
        if (!placesOpen) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPlacesOpen(false);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [placesOpen]);

    const sail = useCallback((id: IslandId) => {
        world.current?.sailTo(id);
        setPlacesOpen(false);
        setMoved(true);
    }, []);

    const start = () => {
        world.current?.start();
        setPhase("playing");
    };

    const toggleSound = () => {
        const next = !sound;
        world.current?.sound.setEnabled(next);
        setSound(next);
    };

    const setLabel = (id: IslandId) => (el: HTMLButtonElement | null) => {
        if (el) labels.current.set(id, el);
        else labels.current.delete(id);
        world.current?.setLabel(id, el);
    };

    const playing = phase === "playing";
    const card = playing && near && !dismissed ? islandById(near) : null;
    const cardOpen = card !== null;

    // Slide the picture over while a card is open, so it never hides the island:
    // right of the card on wider screens, above the sheet on phones.
    useEffect(() => {
        const apply = () => {
            const w = world.current;
            if (!w) return;
            if (!cardOpen) w.setViewShift(0, 0);
            else if (window.innerWidth >= 640) w.setViewShift(210, 0);
            else w.setViewShift(0, Math.round(window.innerHeight * 0.24));
        };
        apply();
        window.addEventListener("resize", apply);
        return () => window.removeEventListener("resize", apply);
    }, [cardOpen]);

    return (
        <div className={`ed ${sans.variable} ${display.variable} fixed inset-0 overflow-hidden bg-ed-paper font-ed font-normal text-ed-ink antialiased`}>
            {/* The 3D world. */}
            <div ref={stage} className="absolute inset-0" />

            {/* Island names, placed over the world every frame. Pointer only:
                keyboard users get the same islands from the Places list. */}
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                {islands.map((i) => (
                    <button
                        key={i.id}
                        ref={setLabel(i.id)}
                        type="button"
                        tabIndex={-1}
                        onClick={() => playing && sail(i.id)}
                        style={{ opacity: 0 }}
                        className="absolute left-0 top-0 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-ed-line bg-ed-surface/90 px-3 py-1 text-[12px] font-semibold text-ed-ink shadow-sm backdrop-blur transition-colors hover:border-ed-accent/50"
                    >
                        {visited.includes(i.id) && <Icon path={mdiCheck} className="h-3.5 w-3.5 text-ed-accent" />}
                        {i.name}
                    </button>
                ))}
            </div>

            {/* ── Top bar ── */}
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 sm:p-5">
                <div className={`pointer-events-auto ${panel} flex shrink-0 items-center gap-2.5 py-1.5 pl-1.5 pr-3 sm:gap-3 sm:py-2 sm:pl-2 sm:pr-4`}>
                    <Image src={avatar} alt="" width={36} height={36} priority className="h-9 w-9 rounded-full object-cover ring-1 ring-ed-line" />
                    <div className="min-w-0">
                        <h1 className="sr-only truncate text-[14px] font-semibold leading-tight text-ed-ink sm:not-sr-only">{person.name}</h1>
                        <p className="hidden truncate text-[12px] leading-tight text-ed-muted sm:block">{person.title}</p>
                        <p className="flex flex-col-reverse items-start gap-1 text-[11px] leading-none text-ed-muted sm:mt-1.5 sm:flex-row sm:items-center sm:gap-1.5 sm:leading-tight">
                            <span className="flex gap-0.5" aria-hidden="true">
                                {islands.map((i) => (
                                    <span key={i.id} className={`h-1.5 w-1.5 rounded-full ${visited.includes(i.id) ? "bg-ed-accent" : "bg-ed-line"}`} />
                                ))}
                            </span>
                            <span>
                                <span className="hidden sm:inline">Explored </span>
                                {visited.length} of {islands.length}
                            </span>
                        </p>
                    </div>
                </div>

                <div className="pointer-events-auto flex flex-col items-end gap-3">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setPlacesOpen((o) => !o)}
                                aria-expanded={placesOpen}
                                aria-controls="places"
                                disabled={!playing}
                                className={`${iconButton} disabled:opacity-50 sm:w-auto sm:gap-1.5 sm:px-4`}
                            >
                                <Icon path={mdiMapMarkerOutline} />
                                <span className="sr-only text-[13px] font-medium sm:not-sr-only">Places</span>
                            </button>
                            {placesOpen && (
                                <div id="places" className={`${panel} fixed inset-x-3 top-[60px] z-20 max-h-[calc(100dvh-84px)] overflow-y-auto p-2 sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[280px]`}>
                                    <p className="px-3 pb-1 pt-2 text-[11px] font-medium uppercase tracking-[0.1em] text-ed-muted">Sail to</p>
                                    <ul>
                                        {islands.map((i) => (
                                            <li key={i.id}>
                                                <button
                                                    type="button"
                                                    onClick={() => sail(i.id)}
                                                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-ed-ink/5"
                                                >
                                                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${visited.includes(i.id) ? "bg-ed-accent/15 text-ed-accent" : "bg-ed-ink/5 text-ed-muted"}`}>
                                                        {visited.includes(i.id) ? <Icon path={mdiCheck} className="h-3.5 w-3.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                                                    </span>
                                                    <span className="min-w-0">
                                                        <span className="block text-[13px] font-medium text-ed-ink">{i.name}</span>
                                                        <span className="block text-[12px] text-ed-muted">{i.hint}</span>
                                                    </span>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                        <button type="button" onClick={toggleSound} aria-pressed={sound} aria-label="Sound" title={sound ? "Sound on" : "Sound off"} className={iconButton}>
                            <Icon path={sound ? mdiVolumeHigh : mdiVolumeOff} />
                        </button>
                        <button type="button" onClick={() => world.current?.horn()} disabled={!playing} aria-label="Sound the horn" title="Horn (H)" className={`${iconButton} disabled:opacity-50`}>
                            <Icon path={mdiBullhornOutline} />
                        </button>
                        <div className="rounded-full border border-ed-line bg-ed-surface/90 shadow-sm backdrop-blur">
                            <ThemeToggle />
                        </div>
                        <a href="/pro" title="Classic portfolio" className={`${iconButton} sm:w-auto sm:gap-1.5 sm:px-4`}>
                            <Icon path={mdiViewDashboardOutline} />
                            <span className="sr-only text-[13px] font-medium sm:not-sr-only">Classic view</span>
                        </a>
                    </div>

                    {/* Minimap: click an island to sail there. */}
                    <svg
                        viewBox={`${-MAP - 4} ${-MAP - 4} ${(MAP + 4) * 2} ${(MAP + 4) * 2}`}
                        aria-hidden="true"
                        className={`${panel} hidden h-[150px] w-[150px] md:block ${playing ? "" : "opacity-0"} transition-opacity`}
                    >
                        <circle r={MAP + 2} className="fill-ed-accent/[0.06]" />
                        {islands.map((i) => (
                            <g key={i.id} onClick={() => playing && sail(i.id)} className="cursor-pointer">
                                <circle cx={i.x} cy={i.z} r={i.r + 2} className={visited.includes(i.id) ? "fill-ed-accent/70" : "fill-ed-muted/40"} />
                                {near === i.id && <circle cx={i.x} cy={i.z} r={i.r + 4.5} className="fill-none stroke-ed-accent" strokeWidth={1.2} />}
                            </g>
                        ))}
                        <g ref={mapBoat}>
                            <path d="M0 -4.5 L3 3.5 L0 2 L-3 3.5 Z" className="fill-ed-ink" />
                        </g>
                    </svg>
                </div>
            </div>

            {/* ── Island card ── */}
            {card && (
                <section
                    key={card.id}
                    aria-label={card.name}
                    className={`ed-rise ${panel} absolute inset-x-3 bottom-[84px] max-h-[48vh] overflow-y-auto overscroll-contain p-5 sm:inset-x-auto sm:bottom-5 sm:left-5 sm:max-h-[min(72vh,660px)] sm:w-[400px] sm:p-6`}
                >
                    <button
                        type="button"
                        onClick={() => setDismissed(true)}
                        aria-label="Close"
                        className="float-right -mr-2 -mt-2 ml-2 grid h-8 w-8 place-items-center rounded-full text-ed-muted transition-colors hover:bg-ed-ink/5 hover:text-ed-ink"
                    >
                        <Icon path={mdiClose} />
                    </button>
                    <IslandCard island={card} onSail={sail} />
                </section>
            )}

            {/* ── Controls hint, until the first move ── */}
            {playing && !moved && (
                <p className={`ed-rise pointer-events-none absolute inset-x-3 mx-auto w-fit max-w-[calc(100%-24px)] ${panel} flex items-center gap-2 whitespace-nowrap px-4 py-2 text-[12px] text-ed-ink-2 ${card ? "bottom-[calc(48vh+96px)] sm:bottom-6" : "bottom-24 sm:bottom-6"} sm:left-[420px] sm:right-0`}>
                    {touch ? (
                        "Touch and hold the water to sail, or tap an island"
                    ) : (
                        <>
                            <span className={keycap}>W</span><span className={keycap}>A</span><span className={keycap}>S</span><span className={keycap}>D</span>
                            or arrows to sail · <span className={keycap}>Shift</span> faster · click an island to go there
                        </>
                    )}
                </p>
            )}

            {/* ── All islands found ── */}
            {complete && playing && (
                <div className={`ed-rise ${panel} absolute inset-x-0 top-24 mx-auto w-[min(380px,calc(100vw-24px))] p-5 text-center sm:top-6`}>
                    <p className="font-display text-[17px] font-semibold text-ed-ink">You&apos;ve explored every island.</p>
                    <p className="mt-1 text-[13px] text-ed-ink-2">Thanks for sailing by. If you&apos;re building something with AI, I&apos;d love to hear about it.</p>
                    <div className="mt-4 flex justify-center gap-2">
                        <a href={`mailto:${person.email}`} className="inline-flex items-center gap-2 rounded-full bg-ed-ink px-4 py-2 text-[13px] font-medium text-ed-paper">
                            <Icon path={mdiEmailOutline} />
                            Email me
                        </a>
                        <button type="button" onClick={() => setComplete(false)} className="rounded-full border border-ed-line px-4 py-2 text-[13px] font-medium text-ed-ink">
                            Keep sailing
                        </button>
                    </div>
                </div>
            )}

            {/* ── Welcome ── */}
            {(phase === "loading" || phase === "ready") && (
                <div className="absolute inset-0 grid place-items-center bg-ed-paper/30 p-4">
                    <div role="dialog" aria-modal="true" aria-labelledby="welcome-title" className={`ed-rise ${panel} w-full max-w-[440px] p-6 sm:p-8`}>
                        <p className="text-[12px] font-medium text-ed-accent">Welcome aboard</p>
                        <h2 id="welcome-title" className="mt-2 font-display text-[28px] font-semibold leading-[1.1] tracking-[-0.02em] text-ed-ink sm:text-[32px]">
                            Sail through my work.
                        </h2>
                        <p className="mt-3 text-[14px] leading-[1.65] text-ed-ink-2">
                            Each island is a piece of it: AI products, open source, experience, and a way to reach me.
                            Steer close to one to read about it.
                        </p>
                        <ul className="mt-5 space-y-2.5 text-[13px] text-ed-ink-2">
                            {touch ? (
                                <>
                                    <li>Touch and hold the water to sail toward your finger.</li>
                                    <li>Tap an island, or open Places, to sail there by itself.</li>
                                </>
                            ) : (
                                <>
                                    <li className="flex items-center gap-1.5">
                                        <span className={keycap}>W</span><span className={keycap}>A</span><span className={keycap}>S</span><span className={keycap}>D</span>
                                        <span className="ml-1">or the arrow keys to steer</span>
                                    </li>
                                    <li className="flex items-center gap-1.5">
                                        <span className={keycap}>Shift</span><span className="ml-1">to go faster,</span>
                                        <span className={keycap}>H</span><span className="ml-1">for the horn</span>
                                    </li>
                                    <li>Or click an island, or hold the mouse on the water, to sail there.</li>
                                </>
                            )}
                        </ul>
                        <div className="mt-7 flex flex-wrap items-center gap-3">
                            <button
                                ref={startButton}
                                type="button"
                                onClick={start}
                                disabled={phase !== "ready"}
                                className="inline-flex items-center gap-2 rounded-full bg-ed-ink px-5 py-2.5 text-sm font-medium text-ed-paper transition-opacity hover:opacity-85 disabled:opacity-60"
                            >
                                {phase === "ready" ? "Start sailing" : "Filling the sea…"}
                            </button>
                            <a href="/pro" className="text-sm font-medium text-ed-muted underline decoration-ed-line underline-offset-4 transition-colors hover:text-ed-ink">
                                Prefer a classic page?
                            </a>
                        </div>
                    </div>
                </div>
            )}

            {phase === "error" && (
                <div className="absolute inset-0 grid place-items-center p-4">
                    <div className={`${panel} max-w-[420px] p-6 text-center`}>
                        <p className="font-display text-[20px] font-semibold text-ed-ink">This sea needs WebGL.</p>
                        <p className="mt-2 text-[14px] text-ed-ink-2">Your browser doesn&apos;t offer it, but the whole portfolio is here as a classic page.</p>
                        <a href="/pro" className="mt-5 inline-flex rounded-full bg-ed-ink px-5 py-2.5 text-sm font-medium text-ed-paper">Open the portfolio</a>
                    </div>
                </div>
            )}

            <p className="sr-only" aria-live="polite">{announcement}</p>
        </div>
    );
}
