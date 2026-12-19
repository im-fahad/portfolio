// The sea's surface: a few sine waves added together. The same formula runs on
// the GPU (to move the water) and in JavaScript (so the boat, buoys and wake
// ride the same waves), which is why it lives in one place.

const raw = [
    { dx: 0.8, dz: 0.6, k: 0.16, w: 0.9, a: 0.3 },
    { dx: -0.5, dz: 0.86, k: 0.27, w: 1.3, a: 0.17 },
    { dx: 0.2, dz: -0.98, k: 0.47, w: 1.9, a: 0.08 },
];

const waves = raw.map(({ dx, dz, ...rest }) => {
    const len = Math.hypot(dx, dz);
    return { dx: dx / len, dz: dz / len, ...rest };
});

// Height of the sea at (x, z) at time t, scaled by amp (lower with reduced motion).
export function waveHeight(x: number, z: number, t: number, amp: number) {
    let h = 0;
    for (const w of waves) h += w.a * Math.sin((w.dx * x + w.dz * z) * w.k + t * w.w);
    return h * amp;
}

const f = (n: number) => n.toFixed(4);

// The same function in GLSL.
export const waveGLSL = /* glsl */ `
float waveHeight(vec2 p, float t, float amp) {
    float h = 0.0;
${waves.map((w) => `    h += ${f(w.a)} * sin(dot(vec2(${f(w.dx)}, ${f(w.dz)}), p) * ${f(w.k)} + t * ${f(w.w)});`).join("\n")}
    return h * amp;
}
`;
