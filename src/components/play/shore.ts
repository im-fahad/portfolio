// The shape of every island, from its grassy top down the beach and the
// underwater shelf to the sea floor. It lives here once, in TypeScript (to
// build the terrain, place grass and keep the boat off the sand) and in GLSL
// (so the water knows how deep it is: clear over sand, deep blue where the
// shelf drops away, foam where waves wash up the beach).
//
// Pure maths with no three.js objects, so any module can import it.
import { islands } from "./islands";
import { waveGLSL } from "./waves";

// Top of the grass on every island; props stand on it.
export const GROUND = 1;
// The sea floor away from the islands.
export const SEA_FLOOR = -4;
// Where the beach meets still water, as a fraction of the shore radius.
const WATERLINE = 0.99;

const TAU = Math.PI * 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => {
    const x = Math.min(1, Math.max(0, t));
    return x * x * (3 - 2 * x);
};
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// A tiny seeded generator (the same as props.random, kept here so this file
// has no dependencies).
function seeded(seed: number) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

interface Shape {
    // Phases of the waves in the coastline, so no two islands share an outline.
    s1: number;
    s2: number;
    // Phases and height of the hills.
    h1: number;
    h2: number;
    hill: number;
}

export const shapes: Shape[] = islands.map((_, i) => {
    const r = seeded(i * 7919 + 3);
    return { s1: r() * TAU, s2: r() * TAU, h1: r() * TAU, h2: r() * TAU, hill: 0.35 + r() * 0.3 };
});

// The coastline: how far the shore reaches at polar angle a, as a fraction
// of the island's radius (0.86 to 1). Angles are atan2(z, x), island-local.
export function shoreFactor(i: number, a: number) {
    const s = shapes[i];
    return 0.93 + 0.07 * (0.6 * Math.sin(3 * a + s.s1) + 0.4 * Math.sin(5 * a + s.s2));
}

// Height of the ground by u, the distance from the center over the shore
// radius: a flat top for the props, a grassy edge, a sloping beach, then a
// shallow shelf that falls away to the sea floor by u = 2.
export function profile(u: number) {
    if (u < 0.8) return GROUND;
    if (u < 0.9) return lerp(GROUND, 0.52, smooth((u - 0.8) / 0.1));
    if (u < 1.0) return lerp(0.52, -0.06, (u - 0.9) / 0.1);
    if (u < 1.12) return lerp(-0.06, -0.55, (u - 1.0) / 0.12);
    if (u < 2.0) return lerp(-0.55, -3.4, smooth((u - 1.12) / 0.88));
    return Math.max(SEA_FLOOR, -3.4 - (u - 2) * 2);
}

// Rolling hills on the ring between the props and the beach, kept clear of
// the dock so the path down to it stays open.
function hills(i: number, a: number, u: number, dockAngle: number) {
    if (u <= 0.58 || u >= 0.86) return 0;
    const s = shapes[i];
    const bump = Math.max(0, 0.6 * Math.sin(2 * a + s.h1) + 0.4 * Math.sin(4 * a + s.h2));
    const dockPolar = Math.atan2(Math.cos(dockAngle), Math.sin(dockAngle));
    const clear = smooth((Math.abs(wrap(a - dockPolar)) - 0.35) / 0.4);
    return bump * s.hill * Math.sin((Math.PI * (u - 0.58)) / 0.28) * clear;
}

// Ground height at an island-local point, hills and the dock path included.
// The dock runs from the center along (sin dockAngle, cos dockAngle).
export function groundAt(i: number, x: number, z: number, dockAngle: number) {
    const r = islands[i].r;
    const a = Math.atan2(z, x);
    const u = Math.hypot(x, z) / (r * shoreFactor(i, a));
    let h = profile(u) + hills(i, a, u, dockAngle);
    // A sandy ramp down to the dock, so the planks start at ground level.
    const along = x * Math.sin(dockAngle) + z * Math.cos(dockAngle);
    const across = Math.abs(x * Math.cos(dockAngle) - z * Math.sin(dockAngle));
    if (along > r * 0.5 && across < 1.3) {
        const ramp = lerp(GROUND, 0.56, smooth((along - r * 0.5) / (r * 0.3)));
        h = Math.min(h, lerp(ramp, h, smooth((across - 0.8) / 0.5)));
    }
    return h;
}

// True if an island-local point is on the path to the dock.
export function onDockPath(i: number, x: number, z: number, dockAngle: number) {
    const along = x * Math.sin(dockAngle) + z * Math.cos(dockAngle);
    const across = Math.abs(x * Math.cos(dockAngle) - z * Math.sin(dockAngle));
    return along > islands[i].r * 0.45 && across < 1.4;
}

// Distance from island i's center to its waterline, toward world point (x, z).
export function shoreRadius(i: number, x: number, z: number) {
    const isl = islands[i];
    return isl.r * shoreFactor(i, Math.atan2(z - isl.z, x - isl.x)) * WATERLINE;
}

// Height of the sea floor (or the land) at a world point.
export function floorAt(x: number, z: number) {
    let h = SEA_FLOOR;
    for (let i = 0; i < islands.length; i++) {
        const isl = islands[i];
        const dx = x - isl.x;
        const dz = z - isl.z;
        const d = Math.hypot(dx, dz);
        if (d > isl.r * 2.2) continue;
        h = Math.max(h, profile(d / (isl.r * shoreFactor(i, Math.atan2(dz, dx)))));
    }
    return h;
}

// Waves calm down over the shallows, so they lap at the beach instead of
// flooding it. Multiplies the wave amplitude.
export function shoalDamp(floor: number) {
    return lerp(0.35, 1, smooth((-floor - 0.2) / 2.8));
}

// ─── GLSL ─────────────────────────────────────────────────────────────────────
const n = islands.length;
const f = (v: number) => v.toFixed(4);

export const shoreGLSL = /* glsl */ `
uniform vec3 uIsle[${n}];
uniform vec2 uIsleShape[${n}];

float isleProfile(float u) {
    if (u < 0.8) return ${f(GROUND)};
    if (u < 0.9) return mix(${f(GROUND)}, 0.52, smoothstep(0.0, 1.0, (u - 0.8) / 0.1));
    if (u < 1.0) return mix(0.52, -0.06, (u - 0.9) / 0.1);
    if (u < 1.12) return mix(-0.06, -0.55, (u - 1.0) / 0.12);
    if (u < 2.0) return mix(-0.55, -3.4, smoothstep(0.0, 1.0, (u - 1.12) / 0.88));
    return max(${f(SEA_FLOOR)}, -3.4 - (u - 2.0) * 2.0);
}

// x: height of the sea floor at p. y: distance past the nearest shoreline.
vec2 seaFloor(vec2 p) {
    float floorY = ${f(SEA_FLOOR)};
    float shore = 1000.0;
    for (int i = 0; i < ${n}; i++) {
        vec2 d = p - uIsle[i].xy;
        float dist = length(d);
        if (dist > uIsle[i].z * 2.2) {
            shore = min(shore, dist - uIsle[i].z);
            continue;
        }
        float a = atan(d.y, d.x);
        float R = uIsle[i].z * (0.93 + 0.07 * (0.6 * sin(3.0 * a + uIsleShape[i].x) + 0.4 * sin(5.0 * a + uIsleShape[i].y)));
        floorY = max(floorY, isleProfile(dist / R));
        shore = min(shore, dist - R);
    }
    return vec2(floorY, shore);
}

${waveGLSL}

float shoalDamp(float floorY) {
    return mix(0.35, 1.0, smoothstep(0.2, 3.0, -floorY));
}

// The water's height at p: the waves, calmer over the shallows.
float seaSurface(vec2 p, float t, float amp) {
    return waveHeight(p, t, amp * shoalDamp(seaFloor(p).x));
}
`;

// Uniform values for shoreGLSL, shared by every material that uses it.
export function shoreUniforms() {
    return {
        uIsle: { value: islands.map((i) => [i.x, i.z, i.r]).flat() },
        uIsleShape: { value: shapes.map((s) => [s.s1, s.s2]).flat() },
    };
}
