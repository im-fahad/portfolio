"use client";

import { useEffect, useState, type ReactNode } from "react";
import { mdiWeatherNight, mdiWhiteBalanceSunny } from "@mdi/js";

import Icon from "./Icon";
import { THEME_KEY, type DefaultTheme } from "./theme";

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

const editorialStyle =
    "grid h-9 w-9 place-items-center rounded-full text-ed-muted transition-colors hover:bg-ed-ink/5 hover:text-ed-ink";

// Light/dark switch. The page starts in its default theme (set before paint by
// themeScriptFor, with the same defaultTheme); a click overrides it and is
// remembered on this device. Styled for the editorial page unless another page
// passes its own className. nativeTitle={false} drops the browser tooltip, for
// a page that shows its own label, which it can pass as children.
export default function ThemeToggle({
    className = editorialStyle,
    defaultTheme = "system",
    nativeTitle = true,
    children,
}: Readonly<{ className?: string; defaultTheme?: DefaultTheme; nativeTitle?: boolean; children?: ReactNode }>) {
    // null until mounted: the server cannot know the theme.
    const [dark, setDark] = useState<boolean | null>(null);

    useEffect(() => {
        const root = document.documentElement;

        // themeScript has already done this on a full page load; repeat it for
        // pages reached by client-side navigation, where inline scripts don't run.
        const media = window.matchMedia(DARK_QUERY);
        let saved: string | null = null;
        try {
            saved = localStorage.getItem(THEME_KEY);
        } catch {
            // Storage blocked: follow the system.
        }
        const isDark = saved ? saved === "dark" : defaultTheme === "dark" || media.matches;
        root.classList.toggle("dark", isDark);
        setDark(isDark);

        // A page that defaults to dark ignores the system setting.
        if (defaultTheme === "dark") return;

        // Keep following the system setting until the visitor picks a theme.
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
    }, [defaultTheme]);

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
            title={nativeTitle ? (dark ? "Switch to light theme" : "Switch to dark theme") : undefined}
            className={className}
        >
            {/* Both icons render; CSS shows the right one before React loads. */}
            <Icon path={mdiWeatherNight} className="h-[18px] w-[18px] dark:hidden" />
            <Icon path={mdiWhiteBalanceSunny} className="hidden h-[18px] w-[18px] dark:block" />
            {children}
        </button>
    );
}
