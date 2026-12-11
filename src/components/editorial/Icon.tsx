// A Material Design icon path (from @mdi/js) as a decorative inline SVG.
// Works in server components, unlike @mdi/react.
export default function Icon({ path, className = "h-4 w-4" }: Readonly<{ path: string; className?: string }>) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className}>
            <path d={path} fill="currentColor" />
        </svg>
    );
}
