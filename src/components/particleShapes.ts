// Point clouds for the /three particle field. Each shape has the same number of
// points, so point i of one shape moves to point i of the next as you scroll:
//   idea    loose dots over the whole view           (About)
//   circuit a PCB: a chip with traces fanning out     (Experience, Projects, Writing)
//   gear    a 3D wireframe gear                       (Open Source)
// That is the IDEEZA story, idea to circuit to 3D part, told by the background.
//
// The idea is a unit box centered on the origin, scaled to the view in the
// shader. The circuit and gear fit a radius of about 1, in the XY plane.

export type Vec3 = [number, number, number];
type Polyline = Vec3[];

// Seeded, so the board and gear look the same on every visit.
export function mulberry32(seed: number) {
    let a = seed;
    return () => {
        a = (a + 0x6d2b79f5) | 0; // `| 0` wraps to 32 bits; Math.trunc would not
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function circle(cx: number, cy: number, r: number, z = 0, segments = 24): Polyline {
    const line: Polyline = [];
    for (let i = 0; i <= segments; i++) {
        const a = (i / segments) * Math.PI * 2;
        line.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]);
    }
    return line;
}

export function rect(cx: number, cy: number, hw: number, hh: number): Polyline {
    return [
        [cx - hw, cy - hh, 0], [cx + hw, cy - hh, 0], [cx + hw, cy + hh, 0],
        [cx - hw, cy + hh, 0], [cx - hw, cy - hh, 0],
    ];
}

// Spreads `count` points evenly along the lines by length, then shuffles them,
// so a morph looks like dust re-forming rather than lines sliding into place.
function sampleAlong(lines: Polyline[], count: number, rand: () => number, jitter = 0.004): Float32Array {
    const segments: { a: Vec3; b: Vec3; start: number; length: number }[] = [];
    let total = 0;
    for (const line of lines) {
        for (let i = 0; i < line.length - 1; i++) {
            const a = line[i];
            const b = line[i + 1];
            const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
            if (length === 0) continue;
            segments.push({ a, b, start: total, length });
            total += length;
        }
    }

    const order = Array.from({ length: count }, (_, i) => i);
    for (let i = count - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
    }

    const out = new Float32Array(count * 3);
    let s = 0;
    for (let i = 0; i < count; i++) {
        const distance = ((i + rand() * 0.5) / count) * total;
        while (s < segments.length - 1 && segments[s].start + segments[s].length < distance) s++;
        const { a, b, start, length } = segments[s];
        const t = Math.min(1, (distance - start) / length);
        const k = order[i] * 3;
        out[k] = a[0] + (b[0] - a[0]) * t + (rand() - 0.5) * jitter;
        out[k + 1] = a[1] + (b[1] - a[1]) * t + (rand() - 0.5) * jitter;
        out[k + 2] = a[2] + (b[2] - a[2]) * t + (rand() - 0.5) * jitter;
    }
    return out;
}

// ─── Shapes ───────────────────────────────────────────────────────────────────
function ideaPoints(count: number, rand: () => number): Float32Array {
    const out = new Float32Array(count * 3);
    for (let i = 0; i < out.length; i++) out[i] = rand() - 0.5;
    return out;
}

// A square board: outline, mounting holes, a central chip with six pins a side,
// each pin's trace running out, bending 45° to fan apart, and ending at a via.
// Small parts sit in the corners the traces leave free.
function circuitLines(rand: () => number): Polyline[] {
    const lines: Polyline[] = [rect(0, 0, 1, 1), rect(0, 0, 0.28, 0.28), rect(0, 0, 0.17, 0.17)];
    for (const x of [-0.88, 0.88]) for (const y of [-0.88, 0.88]) lines.push(circle(x, y, 0.045));
    for (const x of [-0.7, 0.7]) for (const y of [-0.72, 0.72]) {
        lines.push(rect(x, y, 0.09, 0.045), circle(x - 0.09, y, 0.025, 0, 12), circle(x + 0.09, y, 0.025, 0, 12));
    }

    // Built for the top side (traces heading +y), then turned for the others.
    const pins = [-0.2, -0.12, -0.04, 0.04, 0.12, 0.2];
    for (let side = 0; side < 4; side++) {
        const angle = (-side * Math.PI) / 2;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const turn = (p: Vec3): Vec3 => [p[0] * cos - p[1] * sin, p[0] * sin + p[1] * cos, 0];

        for (const x of pins) {
            const out = Math.sign(x) * (0.04 + Math.abs(x) * 1.5); // fan-out grows toward the edges
            const bend = 0.4; // every trace bends at the same height, so none cross
            const end = 0.62 + rand() * 0.24;
            lines.push(
                ([[x, 0.28, 0], [x, 0.33, 0]] as Vec3[]).map(turn), // pin
                ([[x, 0.33, 0], [x, bend, 0], [x + out, bend + Math.abs(out), 0], [x + out, end, 0]] as Vec3[]).map(turn),
                circle(x + out, end + 0.025, 0.025, 0, 12).map(turn), // via
            );
        }
    }
    return lines;
}

// A 14-tooth gear with a bore and five lightening holes, extruded: both faces,
// plus the vertical edges at each tooth corner.
function gearLines(): Polyline[] {
    const teeth = 14;
    const outer = 1;
    const root = 0.84;
    const half = 0.13;
    const step = (Math.PI * 2) / teeth;

    const profile: [number, number][] = [];
    for (let i = 0; i < teeth; i++) {
        const a = i * step;
        profile.push(
            [root, a], [outer, a + 0.18 * step], [outer, a + 0.42 * step],
            [root, a + 0.6 * step], [root, a + 0.8 * step],
        );
    }
    profile.push(profile[0]);
    const at = ([r, a]: [number, number], z: number): Vec3 => [Math.cos(a) * r, Math.sin(a) * r, z];

    const lines: Polyline[] = [];
    for (const z of [half, -half]) {
        lines.push(profile.map((p) => at(p, z)), circle(0, 0, 0.24, z, 32), circle(0, 0, 0.36, z, 32));
        for (let h = 0; h < 5; h++) {
            const a = (h / 5) * Math.PI * 2 + 0.3;
            lines.push(circle(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.11, z, 20));
        }
    }
    // The first four profile points of each tooth are its corners; the fifth is mid-root.
    profile.slice(0, -1).forEach((p, i) => {
        if (i % 5 !== 4) lines.push([at(p, half), at(p, -half)]);
    });
    return lines;
}

export interface Shapes {
    idea: Float32Array;
    circuit: Float32Array;
    gear: Float32Array;
    // One random number per point, for size, brightness and morph timing.
    seeds: Float32Array;
}

export function buildShapes(count: number): Shapes {
    const rand = mulberry32(20261210);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) seeds[i] = rand();
    return {
        idea: ideaPoints(count, rand),
        circuit: sampleAlong(circuitLines(rand), count, rand),
        gear: sampleAlong(gearLines(), count, rand),
        seeds,
    };
}
