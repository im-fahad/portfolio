"use client";

import { useEffect } from "react";
import { Accessify as AccessifyCore } from "@glitchlab/accessify";

// Floating accessibility widget. Mounted in app/layout so it appears on every
// route. The resume pages place their "Download PDF" button at bottom-left
// so this widget can sit at bottom-right without overlap.
//
// Started here instead of with the package's <AccessifyWidget>, which calls
// destroy() when its effect cleans up. destroy() unwraps and removes
// #accessify-host, the wrapper app/layout renders around the page, and React
// runs effects twice in development (mount, clean up, mount), so the widget
// would rebuild that wrapper outside React and the next in-app page change
// would crash. The layout never unmounts, so start the widget once per page
// load and never destroy it. The DOM check also covers hot reloads.
export default function Accessify() {
    useEffect(() => {
        if (document.querySelector(".accessify-root")) return;
        new AccessifyCore({ position: "bottom-right", size: "M", colorScheme: "light", lang: "en" }).mount();
    }, []);

    return null;
}
