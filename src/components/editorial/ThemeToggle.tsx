"use client";

import { useEffect, useState } from "react";
import { mdiWeatherNight, mdiWhiteBalanceSunny } from "@mdi/js";

import Icon from "./Icon";
import { THEME_KEY } from "./theme";

const DARK_QUERY = "(prefers-color-scheme: dark)";

// Fades colors for a moment while the theme changes, unless motion is reduced.
function withTransition(change: () => void) {
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        change();
        return;
    }
    root.classList.add("ed-theming");
    change();
    window.setTimeout(() => root.classList.remove("ed-theming"), 320);
}

// Light/dark switch. The page starts in the system theme (set before paint by
// themeScript); a click overrides it and is remembered on this device.
export default function ThemeToggle() {
    // null until mounted: the server cannot know the theme.
    const [dark, setDark] = useState<boolean | null>(null);

    useEffect(() => {
        const root = document.documentElement;
        setDark(root.classList.contains("dark"));

        // Keep following the system setting until the visitor picks a theme.
        const media = window.matchMedia(DARK_QUERY);
        const onSystemChange = (event: MediaQueryListEvent) => {
            try {
                if (localStorage.getItem(THEME_KEY)) return;
            } catch {
                // Storage blocked: just follow the system.
            }
            withTransition(() => root.classList.toggle("dark", event.matches));
            setDark(event.matches);
        };
        media.addEventListener("change", onSystemChange);
        return () => media.removeEventListener("change", onSystemChange);
    }, []);

    const toggle = () => {
        const root = document.documentElement;
        const next = !root.classList.contains("dark");
        withTransition(() => root.classList.toggle("dark", next));
        try {
            localStorage.setItem(THEME_KEY, next ? "dark" : "light");
        } catch {
            // Storage blocked: the choice lasts for this visit only.
        }
        setDark(next);
    };

    return (
        <button
            type="button"
            onClick={toggle}
            aria-label="Dark theme"
            aria-pressed={dark ?? undefined}
            title={dark ? "Switch to light theme" : "Switch to dark theme"}
            className="grid h-9 w-9 place-items-center rounded-full text-ed-muted transition-colors hover:bg-ed-ink/5 hover:text-ed-ink"
        >
            {/* Both icons render; CSS shows the right one before React loads. */}
            <Icon path={mdiWeatherNight} className="h-[18px] w-[18px] dark:hidden" />
            <Icon path={mdiWhiteBalanceSunny} className="hidden h-[18px] w-[18px] dark:block" />
        </button>
    );
}
