// The ground of each island, built from the profile in shore.ts: a low-poly
// terrain from grassy hills down a sloping beach into clear shallows, then
// the things that grow on it: grass tufts and flowers on land, dune grass by
// the beach, seaweed, rocks and starfish under the water.
import {
    BufferGeometry,
    Color,
    ConeGeometry,
    DodecahedronGeometry,
    ExtrudeGeometry,
    Float32BufferAttribute,
    Group,
    IcosahedronGeometry,
    InstancedMesh,
    Mesh,
    MeshLambertMaterial,
    Object3D,
    Shape,
} from "three";

import { shade } from "./effects";
import { islands } from "./islands";
import { type Kit, random } from "./props";
import { groundAt, onDockPath, profile, shoreFactor } from "./shore";

const TAU = Math.PI * 2;
const smooth = (lo: number, hi: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
    return t * t * (3 - 2 * t);
};

// Rings of the terrain mesh, as u (distance over shore radius). Closer
// together where the shape changes: the grass edge and the beach.
const RINGS = [0.2, 0.4, 0.55, 0.62, 0.68, 0.74, 0.8, 0.85, 0.9, 0.95, 1.0, 1.06, 1.14, 1.26, 1.42, 1.6, 1.8, 2.0];

const GRASS = ["#86c96a", "#7bbf62", "#92d074"].map((c) => new Color(c));
const HILL = new Color("#9dd27a");
const SAND = [new Color("#f1d6a4"), new Color("#ebcf9b")];
const WET = new Color("#d4b47f");
const UNDER = new Color("#ead4a2");
const DEEP = new Color("#4b9597");

function faceColor(h: number, u: number, n: number, out: Color) {
    if (h > 0.78) {
        out.copy(GRASS[Math.floor(n * GRASS.length) % GRASS.length]);
        if (h > 1.12) out.lerp(HILL, Math.min(1, (h - 1.12) * 3));
    } else if (h > 0.22) {
        out.copy(SAND[n > 0.5 ? 1 : 0]);
    } else if (h > -0.14) {
        out.copy(WET);
    } else {
        // Under water: pale sand that darkens and turns blue-green with depth.
        out.copy(UNDER).lerp(DEEP, smooth(-0.14, -3.2, h));
        out.multiplyScalar(0.94 + n * 0.1);
    }
    // A touch darker where the shelf meets the sea floor, so its edge blends in.
    if (u > 1.7) out.multiplyScalar(1 - (u - 1.7) * 0.5);
    return out;
}

// The island's ground as one flat-shaded mesh, in island coordinates.
export function buildTerrain(i: number, dockAngle: number) {
    const isl = islands[i];
    const rand = random(i * 31 + 7);
    const seg = Math.round(32 + isl.r * 2.4);

    // Vertex grid: a center point, then one ring of `seg` points per u.
    const grid: number[][] = [[0, groundAt(i, 0, 0, dockAngle), 0]];
    for (const u of RINGS) {
        for (let s = 0; s < seg; s++) {
            const jitterA = u > 0.6 ? (rand() - 0.5) * (TAU / seg) * 0.35 : 0;
            const a = (s / seg) * TAU + jitterA;
            const d = u * isl.r * shoreFactor(i, a) * (u > 0.85 ? 1 + (rand() - 0.5) * 0.03 : 1);
            const x = Math.cos(a) * d;
            const z = Math.sin(a) * d;
            let y = groundAt(i, x, z, dockAngle);
            if (u > 0.6 && u < 1) y += (rand() - 0.5) * 0.05;
            else if (u >= 1) y += (rand() - 0.5) * 0.18 * Math.min(1, (u - 1) * 4);
            grid.push([x, y, z]);
        }
    }
    const v = (ring: number, s: number) => (ring === 0 ? 0 : 1 + (ring - 1) * seg + (((s % seg) + seg) % seg));

    const positions: number[] = [];
    const colors: number[] = [];
    const color = new Color();
    const tri = (a: number, b: number, c: number, u: number) => {
        const pa = grid[a];
        const pb = grid[b];
        const pc = grid[c];
        positions.push(...pa, ...pb, ...pc);
        faceColor((pa[1] + pb[1] + pc[1]) / 3, u, rand(), color);
        for (let k = 0; k < 3; k++) colors.push(color.r, color.g, color.b);
    };
    for (let s = 0; s < seg; s++) tri(0, v(1, s + 1), v(1, s), 0);
    for (let k = 1; k < RINGS.length; k++) {
        const u = (RINGS[k - 1] + RINGS[k]) / 2;
        for (let s = 0; s < seg; s++) {
            const a = v(k, s);
            const b = v(k, s + 1);
            const c = v(k + 1, s);
            const d = v(k + 1, s + 1);
            tri(a, b, c, u);
            tri(b, d, c, u);
        }
    }

    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mesh = new Mesh(geo, shade(new MeshLambertMaterial({ vertexColors: true, flatShading: true })));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

// ─── Growing things ───────────────────────────────────────────────────────────
interface Instance {
    x: number;
    y: number;
    z: number;
    ry: number;
    rx: number;
    rz: number;
    s: number;
    color: Color;
}

function instanced(geo: BufferGeometry, material: MeshLambertMaterial, list: Instance[], shadows = false) {
    const mesh = new InstancedMesh(geo, material, Math.max(1, list.length));
    const dummy = new Object3D();
    list.forEach((it, k) => {
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(it.rx, it.ry, it.rz);
        dummy.scale.setScalar(it.s);
        dummy.updateMatrix();
        mesh.setMatrixAt(k, dummy.matrix);
        mesh.setColorAt(k, it.color);
    });
    mesh.count = list.length;
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    return mesh;
}

function starfishGeometry() {
    const shape = new Shape();
    for (let k = 0; k < 10; k++) {
        const a = (k / 10) * TAU;
        const r = k % 2 ? 0.07 : 0.2;
        if (k === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.closePath();
    const geo = new ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    return geo;
}

// Grass, flowers, dune grass, seaweed, rocks and starfish for one island, in
// island coordinates.
export function buildFlora(kit: Kit, i: number, dockAngle: number) {
    const isl = islands[i];
    const rand = random(i * 131 + 17);
    const g = new Group();
    // A random island-local point at u in [lo, hi], off the dock path.
    const spot = (lo: number, hi: number) => {
        for (let tries = 0; tries < 12; tries++) {
            const a = rand() * TAU;
            const u = lo + rand() * (hi - lo);
            const d = u * isl.r * shoreFactor(i, a);
            const x = Math.cos(a) * d;
            const z = Math.sin(a) * d;
            if (!onDockPath(i, x, z, dockAngle)) return { x, z, y: groundAt(i, x, z, dockAngle), u };
        }
        return null;
    };

    // Grass: tufts of three blades, greener inland, straw-coloured on the dunes.
    const blades: Instance[] = [];
    const green = ["#5fa84f", "#6db75a", "#4f9c48"].map((c) => new Color(c));
    const dune = ["#b9c46f", "#a8bb63"].map((c) => new Color(c));
    const tufts = Math.round(isl.r * isl.r * 1.6);
    for (let k = 0; k < tufts; k++) {
        const onDune = rand() < 0.3;
        const p = onDune ? spot(0.8, 0.88) : spot(0.5, 0.8);
        if (!p) continue;
        const palette = onDune ? dune : green;
        for (let b = 0; b < 3; b++) {
            blades.push({
                x: p.x + (rand() - 0.5) * 0.18,
                y: p.y - 0.02,
                z: p.z + (rand() - 0.5) * 0.18,
                ry: rand() * TAU,
                rx: (rand() - 0.5) * 0.5,
                rz: (rand() - 0.5) * 0.5,
                s: (onDune ? 1.1 : 0.8) + rand() * 0.5,
                color: palette[Math.floor(rand() * palette.length)],
            });
        }
    }
    const bladeGeo = new ConeGeometry(0.05, 0.42, 3);
    bladeGeo.translate(0, 0.21, 0);
    g.add(instanced(bladeGeo, shade(new MeshLambertMaterial({ flatShading: true }), { sway: 0.22, speed: 2.1 }), blades));

    // Flowers among the grass.
    const petals = ["#ffffff", "#ffd166", "#f4a6c6", "#b69cff"].map((c) => new Color(c));
    const flowers: Instance[] = [];
    for (let k = 0; k < Math.round(isl.r * 2.2); k++) {
        const p = spot(0.45, 0.8);
        if (p) flowers.push({ x: p.x, y: p.y, z: p.z, ry: rand() * TAU, rx: 0, rz: 0, s: 0.8 + rand() * 0.5, color: petals[Math.floor(rand() * petals.length)] });
    }
    const flowerGeo = new IcosahedronGeometry(0.07, 0);
    flowerGeo.translate(0, 0.16, 0);
    g.add(instanced(flowerGeo, shade(new MeshLambertMaterial({ flatShading: true }), { sway: 0.22, speed: 2.1 }), flowers));

    // Seaweed swaying on the shelf, in clumps.
    const weed: Instance[] = [];
    const kelp = ["#3d7a4a", "#4f8a3a", "#2f6b52"].map((c) => new Color(c));
    for (let k = 0; k < Math.round(isl.r * 1.8); k++) {
        const a = rand() * TAU;
        const u = 1.2 + rand() * 0.45;
        const d = u * isl.r * shoreFactor(i, a);
        const cx = Math.cos(a) * d;
        const cz = Math.sin(a) * d;
        const y = profile(u);
        // Tall enough to sway, short enough to stay under the lowest trough.
        const most = -y - 0.4;
        const n = 3 + Math.floor(rand() * 3);
        for (let b = 0; b < n; b++) {
            const s = Math.min(0.7 + rand() * 0.8, most);
            if (s < 0.3) continue;
            weed.push({
                x: cx + (rand() - 0.5) * 0.5,
                y: y - 0.05,
                z: cz + (rand() - 0.5) * 0.5,
                ry: rand() * TAU,
                rx: (rand() - 0.5) * 0.3,
                rz: (rand() - 0.5) * 0.3,
                s,
                color: kelp[Math.floor(rand() * kelp.length)],
            });
        }
    }
    const weedGeo = new ConeGeometry(0.08, 1, 3);
    weedGeo.translate(0, 0.5, 0);
    g.add(instanced(weedGeo, shade(new MeshLambertMaterial({ flatShading: true }), { sway: 0.28, speed: 1.1 }), weed));

    // Rocks on the shelf, and starfish in the shallows.
    for (let k = 0; k < 4; k++) {
        const a = rand() * TAU;
        const u = 1.05 + rand() * 0.45;
        const d = u * isl.r * shoreFactor(i, a);
        const size = 0.35 + rand() * 0.45;
        g.add(kit.mesh(new DodecahedronGeometry(size, 0), rand() > 0.5 ? "#8f9c98" : "#7d8b88", { x: Math.cos(a) * d, y: profile(u) + size * 0.25, z: Math.sin(a) * d, ry: rand() * 6, sy: 0.6 }));
    }
    const star = starfishGeometry();
    for (let k = 0; k < 3; k++) {
        const a = rand() * TAU;
        const u = 1.02 + rand() * 0.1;
        const d = u * isl.r * shoreFactor(i, a);
        if (onDockPath(i, Math.cos(a) * d, Math.sin(a) * d, dockAngle)) continue;
        g.add(kit.mesh(star, rand() > 0.5 ? "#f08a4b" : "#e5604f", { x: Math.cos(a) * d, y: profile(u) + 0.03, z: Math.sin(a) * d, ry: rand() * 6 }));
    }
    return g;
}

// Points over the grass for fireflies, in world coordinates.
export function fireflySpots(i: number, dockAngle: number, count: number) {
    const isl = islands[i];
    const rand = random(i * 53 + 5);
    const out: number[] = [];
    for (let k = 0; k < count; k++) {
        const a = rand() * TAU;
        const d = (0.3 + rand() * 0.6) * isl.r * shoreFactor(i, a);
        const x = Math.cos(a) * d;
        const z = Math.sin(a) * d;
        out.push(isl.x + x, groundAt(i, x, z, dockAngle) + 0.5 + rand() * 1.6, isl.z + z);
    }
    return out;
}
