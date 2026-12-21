// Renders card.html to the share image Next.js serves for every page:
// src/app/opengraph-image.png, copied to src/app/twitter-image.png.
//
//   pnpm share-card
//
// Uses Google Chrome's own headless screenshot, so it needs no packages. Set
// CHROME_PATH if Chrome is not at the default macOS location. Needs a network
// connection to load the Inter font from Google Fonts.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const app = join(here, "../../src/app");
const ogImage = join(app, "opengraph-image.png");
const twitterImage = join(app, "twitter-image.png");

const chrome = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
if (!existsSync(chrome)) {
    console.error(`Google Chrome not found at ${chrome}. Set CHROME_PATH to its executable.`);
    process.exit(1);
}

// A throwaway profile, so a Chrome that is already open is left alone.
const profile = mkdtempSync(join(tmpdir(), "share-card-"));
const startedAt = Date.now();
try {
    execFileSync(chrome, [
        "--headless",
        "--disable-gpu",
        "--hide-scrollbars",
        `--user-data-dir=${profile}`,
        "--force-device-scale-factor=1",
        "--window-size=1200,630",
        // Gives the web font time to load before the screenshot.
        "--virtual-time-budget=10000",
        `--screenshot=${ogImage}`,
        pathToFileURL(join(here, "card.html")).href,
    ], { stdio: "ignore" });
} finally {
    rmSync(profile, { recursive: true, force: true });
}

if (!existsSync(ogImage) || statSync(ogImage).mtimeMs < startedAt) {
    console.error("Chrome exited without writing the image.");
    process.exit(1);
}
copyFileSync(ogImage, twitterImage);
console.log("Wrote src/app/opengraph-image.png and src/app/twitter-image.png");
