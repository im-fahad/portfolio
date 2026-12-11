// Theme for the editorial page: "dark" on <html> or not. The visitor's choice
// is saved under THEME_KEY; with no saved choice, the system setting decides.
export const THEME_KEY = "theme";

// Inlined at the top of the page so the class is set before first paint
// (no flash of the wrong theme). Kept tiny and dependency-free on purpose.
export const themeScript = `(function(){try{var s=localStorage.getItem(${JSON.stringify(THEME_KEY)});var d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})();`;
