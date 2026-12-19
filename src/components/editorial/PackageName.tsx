// "@glitchlab/accessify" → the scope muted, the package name in ink.
export default function PackageName({ name }: Readonly<{ name: string }>) {
    const slash = name.startsWith("@") ? name.indexOf("/") + 1 : 0;
    return (
        <>
            {slash > 0 && <span className="font-normal text-ed-muted">{name.slice(0, slash)}</span>}
            {name.slice(slash)}
        </>
    );
}
