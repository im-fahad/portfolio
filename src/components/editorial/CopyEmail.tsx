"use client";

import { useEffect, useRef, useState } from "react";
import { mdiCheck, mdiContentCopy } from "@mdi/js";

import Icon from "./Icon";

const editorialStyle =
    "inline-flex items-center gap-2 rounded-full border border-ed-line px-5 py-2.5 text-sm font-medium text-ed-ink transition-colors hover:border-ed-ink/30 hover:bg-ed-ink/[0.03]";

// Copies the address for visitors without a mail app set up. Hidden until
// mounted, since it does nothing without JavaScript. Styled for the editorial
// page unless another page passes its own className.
export default function CopyEmail({ email, className = editorialStyle }: Readonly<{ email: string; className?: string }>) {
    const [mounted, setMounted] = useState(false);
    const [copied, setCopied] = useState(false);
    const timer = useRef<number>();

    useEffect(() => {
        setMounted(true);
        return () => window.clearTimeout(timer.current);
    }, []);

    if (!mounted || !navigator.clipboard) return null;

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(email);
            setCopied(true);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setCopied(false), 2000);
        } catch {
            // Permission denied: the mailto link next to this still works.
        }
    };

    return (
        <button
            type="button"
            onClick={copy}
            className={className}
        >
            <Icon path={copied ? mdiCheck : mdiContentCopy} className="h-4 w-4" />
            <span aria-live="polite">{copied ? "Copied" : "Copy email"}</span>
        </button>
    );
}
