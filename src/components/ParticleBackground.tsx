"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// three.js and the field are only downloaded once this decides to show it.
const ParticleField = dynamic(() => import("./ParticleField"), { ssr: false });

// Desktop with a mouse or trackpad: phones and tablets never download it.
const DESKTOP = "(min-width: 1024px) and (pointer: fine)";

interface ParticleBackgroundProps {
    morphAt: string[];
    anchorId: string;
}

// Mounts the particle field after the page has loaded and the browser is idle,
// so it never delays the text.
export default function ParticleBackground(props: Readonly<ParticleBackgroundProps>) {
    const [show, setShow] = useState(false);

    useEffect(() => {
        if (!window.matchMedia(DESKTOP).matches) return;

        let idleId: number | undefined;
        let timeoutId: number | undefined;
        const start = () => {
            if (typeof window.requestIdleCallback === "function") {
                idleId = window.requestIdleCallback(() => setShow(true), { timeout: 2000 });
            } else {
                timeoutId = window.setTimeout(() => setShow(true), 300); // Safari has no requestIdleCallback.
            }
        };
        if (document.readyState === "complete") start();
        else window.addEventListener("load", start, { once: true });

        return () => {
            window.removeEventListener("load", start);
            if (idleId !== undefined) window.cancelIdleCallback(idleId);
            if (timeoutId !== undefined) window.clearTimeout(timeoutId);
        };
    }, []);

    return show ? <ParticleField {...props} /> : null;
}
