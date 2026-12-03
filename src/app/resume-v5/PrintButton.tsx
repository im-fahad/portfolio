"use client";

// Floating "Download PDF" button. Opens the browser's print dialog; choose
// "Save as PDF", paper A4, margins Default, and turn off "Headers and footers".
// Sits bottom-left so the Accessify widget can keep bottom-right.
export default function PrintButton() {
    return (
        <button
            type="button"
            onClick={() => window.print()}
            title="Save as PDF: A4, margins Default, Headers and footers off"
            className="fixed bottom-5 left-5 sm:bottom-8 sm:left-8 z-50 flex items-center gap-2 bg-secondary-700 hover:bg-secondary-800 text-white text-sm font-semibold px-4 py-2.5 sm:px-5 sm:py-3 rounded-full shadow-lg shadow-black/30 ring-1 ring-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white print:hidden"
        >
            <svg xmlns="http://www.w3.org/2000/svg" className="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 16l-5-5 1.41-1.41L11 13.17V4h2v9.17l2.59-2.58L17 11l-5 5zm-7 2h14v2H5v-2z" />
            </svg>
            Download PDF
        </button>
    );
}
