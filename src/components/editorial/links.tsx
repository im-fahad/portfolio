// Link pieces shared by /editorial and /pro.
import { mdiArrowTopRight } from "@mdi/js";

import Icon from "./Icon";
import type { Link, Point } from "./content";

// Opens off-site links in a new tab without handing it this page.
export const external = { target: "_blank", rel: "noreferrer noopener" } as const;

// An off-site link with a small arrow that nudges up and right on hover.
export function ArrowLink({ link }: Readonly<{ link: Link }>) {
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

// An experience bullet: plain text, or text led by a project name (linked when it has a URL).
export function PointText({ point }: Readonly<{ point: Point }>) {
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
