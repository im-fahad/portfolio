// Theme for the editorial, pro and home pages: "dark" on <html> or not. The
// visitor's choice is saved under THEME_KEY and shared by those pages. With no
// saved choice, each page picks its default: the system setting, or dark.
export const THEME_KEY = "theme";

export type DefaultTheme = "system" | "dark";

const fallbackDark: Record<DefaultTheme, string> = {
    system: 'window.matchMedia("(prefers-color-scheme: dark)").matches',
    dark: "true",
};

// Inlined at the top of the page so the class is set before first paint
// (no flash of the wrong theme). Kept tiny and dependency-free on purpose.
export function themeScriptFor(defaultTheme: DefaultTheme) {
    return `(function(){var d=${fallbackDark[defaultTheme]};try{var s=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(s)d=s==="dark"}catch(e){}document.documentElement.classList.toggle("dark",d)})();`;
}

export const themeScript = themeScriptFor("system");
