// Low-poly models for /play, built from three.js primitives (no model files to
// download). Everything is flat-shaded and matte, like painted wooden toys.
import {
    AdditiveBlending,
    BoxGeometry,
    BufferGeometry,
    CircleGeometry,
    ConeGeometry,
    CylinderGeometry,
    DodecahedronGeometry,
    DoubleSide,
    ExtrudeGeometry,
    Float32BufferAttribute,
    Group,
    IcosahedronGeometry,
    Material,
    Mesh,
    MeshBasicMaterial,
    MeshLambertMaterial,
    OctahedronGeometry,
    PlaneGeometry,
    Shape,
    SphereGeometry,
    Texture,
    TorusGeometry,
    type Object3D,
} from "three";

import { shade } from "./effects";
import type { Island } from "./islands";
import { GROUND, groundAt, shoreFactor } from "./shore";

export { GROUND };

// Called every frame with the time in seconds and the frame's length.
export type Tick = (t: number, dt: number) => void;

// A small, seeded random number generator, so islands look the same on every visit.
export function random(seed: number) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

interface At {
    x?: number;
    y?: number;
    z?: number;
    rx?: number;
    ry?: number;
    rz?: number;
    s?: number;
    sx?: number;
    sy?: number;
    sz?: number;
}

export function place<T extends Object3D>(obj: T, at: At = {}) {
    obj.position.set(at.x ?? 0, at.y ?? 0, at.z ?? 0);
    obj.rotation.set(at.rx ?? 0, at.ry ?? 0, at.rz ?? 0);
    const s = at.s ?? 1;
    obj.scale.set(at.sx ?? s, at.sy ?? s, at.sz ?? s);
    return obj;
}

// Shared materials and the list of per-frame animations.
export class Kit {
    private mats = new Map<string, MeshLambertMaterial>();
    // Lit windows and lanterns: brighter at night.
    readonly glows: MeshLambertMaterial[] = [];
    readonly ticks: Tick[] = [];

    mat(color: string) {
        let m = this.mats.get(color);
        if (!m) {
            m = shade(new MeshLambertMaterial({ color, flatShading: true }));
            this.mats.set(color, m);
        }
        return m;
    }

    glow(color: string) {
        const m = shade(new MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.25, flatShading: true }));
        this.glows.push(m);
        return m;
    }

    mesh(geo: BufferGeometry, material: string | Material, at?: At) {
        const m = new Mesh(geo, typeof material === "string" ? this.mat(material) : material);
        m.castShadow = true;
        m.receiveShadow = true;
        return place(m, at);
    }

    tick(fn: Tick) {
        this.ticks.push(fn);
    }
}

const C = {
    sand: "#f1d6a4",
    grass: "#86c96a",
    grassDark: "#6db35a",
    trunk: "#a47148",
    leaf: "#4f9d5b",
    leafLight: "#67b56a",
    rock: "#a3a7a8",
    rockDark: "#8c9192",
    wood: "#b7814f",
    woodDark: "#8a5a35",
    frame: "#23242b",
    white: "#f7f5ef",
    coral: "#e76f51",
    red: "#e14b4b",
    teal: "#2a9d8f",
    yellow: "#f2b84b",
    navy: "#2b2d42",
    lamp: "#ffd58a",
};

// ─── Nature ───────────────────────────────────────────────────────────────────
export function palm(kit: Kit, rand: () => number) {
    const g = new Group();
    const h = 2.1 + rand() * 0.9;
    const lean = (rand() - 0.5) * 0.5;
    g.add(kit.mesh(new CylinderGeometry(0.1, 0.17, h, 6), C.trunk, { x: Math.sin(lean) * h * 0.5, y: Math.cos(lean) * h * 0.5, rz: -lean }));
    const top = new Group();
    place(top, { x: Math.sin(lean) * h, y: Math.cos(lean) * h });
    const leaves = 6;
    for (let i = 0; i < leaves; i++) {
        const pivot = new Group();
        pivot.rotation.set(0, (i / leaves) * Math.PI * 2 + rand() * 0.4, -0.35 - rand() * 0.3);
        pivot.add(kit.mesh(new ConeGeometry(0.34, 1.7, 4), i % 2 ? C.leaf : C.leafLight, { x: 0.8, rz: -Math.PI / 2, sx: 0.25 }));
        top.add(pivot);
    }
    for (let i = 0; i < 3; i++) {
        top.add(kit.mesh(new SphereGeometry(0.11, 6, 4), C.woodDark, { x: Math.cos(i * 2.1) * 0.16, y: -0.12, z: Math.sin(i * 2.1) * 0.16 }));
    }
    g.add(top);
    // A slow sway, each palm on its own beat.
    const phase = rand() * 6;
    kit.tick((t) => {
        top.rotation.z = Math.sin(t * 1.3 + phase) * 0.05;
        top.rotation.x = Math.cos(t * 1.1 + phase) * 0.04;
    });
    return g;
}

export function rock(kit: Kit, size: number, rand: () => number) {
    return kit.mesh(new DodecahedronGeometry(size, 0), rand() > 0.5 ? C.rock : C.rockDark, {
        ry: rand() * 6,
        rx: rand() * 0.5,
        sy: 0.6 + rand() * 0.3,
    });
}

export function bush(kit: Kit, size: number, rand: () => number) {
    return kit.mesh(new IcosahedronGeometry(size, 0), rand() > 0.5 ? C.leafLight : "#5ea65f", { y: size * 0.5, ry: rand() * 6, sy: 0.9 });
}

// ─── Islands ──────────────────────────────────────────────────────────────────
// A wooden dock on posts, facing the given angle (0 = toward the camera). The
// posts reach down to the sea floor, which shows through the clear shallows.
export function dock(kit: Kit, island: Island, dockAngle: number) {
    const dock = new Group();
    dock.rotation.y = dockAngle;
    const { r } = island;
    const start = r * 0.7;
    const length = r * 0.3 + 3.2;
    dock.add(kit.mesh(new BoxGeometry(1.5, 0.14, length), C.wood, { y: 0.62, z: start + length / 2 }));
    for (let i = 0; i < Math.floor(length / 0.5); i++) {
        dock.add(kit.mesh(new BoxGeometry(1.52, 0.02, 0.05), C.woodDark, { y: 0.7, z: start + 0.25 + i * 0.5 }));
    }
    const end = start + length - 0.15;
    // Pairs of posts from the beach out to the end, longer as the water deepens.
    for (let z = end; z > r * 0.92; z -= 1.6) {
        const depth = 0.6 + Math.max(0, (z - r * 0.95) / (r * 0.55)) * 1.6;
        for (const x of [-0.68, 0.68]) dock.add(kit.mesh(new CylinderGeometry(0.09, 0.1, depth + 0.85, 6), C.woodDark, { x, y: 0.85 - (depth + 0.85) / 2, z }));
    }
    // A lantern at the end of the dock.
    dock.add(kit.mesh(new CylinderGeometry(0.05, 0.05, 1.3, 5), C.woodDark, { x: -0.68, y: 1.35, z: end }));
    dock.add(kit.mesh(new BoxGeometry(0.24, 0.3, 0.24), kit.glow(C.lamp), { x: -0.68, y: 2.1, z: end }));
    dock.add(kit.mesh(new ConeGeometry(0.22, 0.18, 4), C.navy, { x: -0.68, y: 2.34, z: end, ry: Math.PI / 4 }));
    // A mooring bollard and a coil of rope.
    dock.add(kit.mesh(new CylinderGeometry(0.11, 0.14, 0.3, 8), C.navy, { x: 0.5, y: 0.84, z: end - 0.6 }));
    dock.add(kit.mesh(new TorusGeometry(0.17, 0.06, 5, 10), "#d8c39a", { x: 0.35, y: 0.74, z: end - 1.4, rx: Math.PI / 2 }));
    return dock;
}

// Palms, rocks and bushes around the rim, clear of the dock and of the
// middle, where the island's own props stand.
export function decorate(kit: Kit, island: Island, index: number, dockAngle: number, count: number, rand: () => number) {
    const g = new Group();
    for (let i = 0, tries = 0; i < count && tries < 80; tries++) {
        const a = rand() * Math.PI * 2;
        const off = Math.atan2(Math.sin(a - dockAngle), Math.cos(a - dockAngle));
        if (Math.abs(off) < 0.6) continue;
        // Keep the front (facing the camera) clear, where the screens stand.
        if (Math.cos(a) > 0.55 && i < count - 1) continue;
        const x = Math.sin(a);
        const z = Math.cos(a);
        const d = island.r * shoreFactor(index, Math.atan2(z, x)) * (0.55 + rand() * 0.17);
        const kind = rand();
        const item = kind < 0.5 ? palm(kit, rand) : kind < 0.75 ? bush(kit, 0.35 + rand() * 0.3, rand) : rock(kit, 0.3 + rand() * 0.35, rand);
        item.position.set(x * d, groundAt(index, x * d, z * d, dockAngle) - 0.03, z * d);
        g.add(item);
        i++;
    }
    // A few rocks at the waterline.
    for (let i = 0; i < 3; i++) {
        const a = rand() * Math.PI * 2;
        if (Math.abs(Math.atan2(Math.sin(a - dockAngle), Math.cos(a - dockAngle))) < 0.7) continue;
        const item = rock(kit, 0.4 + rand() * 0.4, rand);
        const x = Math.sin(a);
        const z = Math.cos(a);
        const d = island.r * shoreFactor(index, Math.atan2(z, x)) * (0.96 + rand() * 0.08);
        item.position.set(x * d, groundAt(index, x * d, z * d, dockAngle) + 0.05, z * d);
        g.add(item);
    }
    return g;
}

// ─── Shared props ─────────────────────────────────────────────────────────────
// A billboard showing a project's screenshot, facing the camera.
export function screen(kit: Kit, texture: Texture, aspect: number, width: number, legs = 0.9) {
    const g = new Group();
    const h = width / aspect;
    for (const x of [-width * 0.3, width * 0.3]) g.add(kit.mesh(new BoxGeometry(0.18, legs + 0.2, 0.18), C.frame, { x, y: (legs + 0.2) / 2 }));
    g.add(kit.mesh(new BoxGeometry(width + 0.32, h + 0.32, 0.2), C.frame, { y: legs + h / 2 }));
    const image = new Mesh(new PlaneGeometry(width, h), new MeshBasicMaterial({ map: texture, toneMapped: false }));
    place(image, { y: legs + h / 2, z: 0.105 });
    g.add(image);
    return { group: g, top: legs + h + 0.16 };
}

function hut(kit: Kit, wall: string, roof: string) {
    const g = new Group();
    g.add(kit.mesh(new BoxGeometry(2.3, 1.5, 1.9), wall, { y: 0.75 }));
    g.add(kit.mesh(new ConeGeometry(2, 1.2, 4), roof, { y: 2.1, ry: Math.PI / 4, sz: 0.85 }));
    g.add(kit.mesh(new BoxGeometry(0.55, 0.9, 0.06), C.woodDark, { y: 0.45, z: 0.96 }));
    const window = kit.glow(C.lamp);
    for (const x of [-0.72, 0.72]) g.add(kit.mesh(new BoxGeometry(0.42, 0.38, 0.06), window, { x, y: 0.95, z: 0.96 }));
    return g;
}

// ─── Island props ─────────────────────────────────────────────────────────────
// Each returns the island's props in island coordinates (the island's center
// at the origin, ground at GROUND). "textures" holds the screenshots.
export interface Textures {
    avatar: Texture;
    shot: Partial<Record<string, { texture: Texture; aspect: number }>>;
}

export function homeProps(kit: Kit, tex: Textures) {
    const g = new Group();
    g.add(place(hut(kit, C.white, C.coral), { x: -1.3, y: GROUND, z: -1.2 }));

    // A round welcome board with my photo.
    const board = new Group();
    board.add(kit.mesh(new BoxGeometry(0.16, 1.7, 0.16), C.woodDark, { y: 0.85 }));
    board.add(kit.mesh(new CylinderGeometry(0.85, 0.85, 0.12, 28), C.white, { y: 2.3, rx: Math.PI / 2 }));
    const photo = new Mesh(new CircleGeometry(0.74, 32), new MeshBasicMaterial({ map: tex.avatar, toneMapped: false }));
    place(photo, { y: 2.3, z: 0.065 });
    board.add(photo);
    g.add(place(board, { x: 2.1, y: GROUND, z: 0.4 }));

    // A flag that ripples in the wind.
    const pole = kit.mesh(new CylinderGeometry(0.05, 0.06, 3.4, 6), C.woodDark, { x: 0.6, y: GROUND + 1.7, z: -2.6 });
    g.add(pole);
    const flagGeo = new PlaneGeometry(1.2, 0.7, 8, 1);
    flagGeo.translate(0.6, 0, 0);
    const base = Float32Array.from(flagGeo.attributes.position.array);
    const flag = new Mesh(flagGeo, new MeshLambertMaterial({ color: C.teal, side: DoubleSide, flatShading: true }));
    flag.castShadow = true;
    place(flag, { x: 0.65, y: GROUND + 3, z: -2.6 });
    g.add(flag);
    kit.tick((t) => {
        const pos = flagGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = base[i * 3];
            pos.setZ(i, Math.sin(x * 4 - t * 5) * 0.1 * x);
        }
        pos.needsUpdate = true;
        flagGeo.computeVertexNormals();
    });
    return g;
}

export function ideezaProps(kit: Kit, tex: Textures) {
    const g = new Group();
    const shot = tex.shot.IDEEZA;
    if (shot) g.add(place(screen(kit, shot.texture, shot.aspect, 6.2).group, { x: -0.6, y: GROUND, z: -2 }));

    // A drone, the kind of hardware IDEEZA designs, hovering beside it.
    const drone = new Group();
    drone.add(kit.mesh(new BoxGeometry(0.8, 0.24, 0.8), C.navy));
    for (const a of [Math.PI / 4, -Math.PI / 4]) drone.add(kit.mesh(new BoxGeometry(2, 0.08, 0.12), C.navy, { ry: a }));
    const rotors: Mesh[] = [];
    for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        const rotor = kit.mesh(new BoxGeometry(0.8, 0.03, 0.1), "#8b8fa3", { x: Math.cos(a) * 0.95, y: 0.14, z: Math.sin(a) * 0.95 });
        rotors.push(rotor);
        drone.add(rotor);
    }
    drone.add(kit.mesh(new SphereGeometry(0.1, 8, 6), kit.glow("#a78bfa"), { y: -0.16 }));
    g.add(place(drone, { x: 4.6, y: GROUND + 2.2, z: 1.6 }));
    kit.tick((t, dt) => {
        drone.position.y = GROUND + 2.2 + Math.sin(t * 1.7) * 0.25;
        drone.rotation.y = Math.sin(t * 0.5) * 0.4;
        drone.rotation.z = Math.sin(t * 1.3) * 0.06;
        for (const r of rotors) r.rotation.y += dt * 30;
    });

    // A circuit chip on the grass.
    const chip = new Group();
    chip.add(kit.mesh(new BoxGeometry(1.5, 0.22, 1.5), "#2f5d62", { y: 0.11 }));
    chip.add(kit.mesh(new BoxGeometry(0.7, 0.1, 0.7), "#1d1f24", { y: 0.27 }));
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
            const o = -0.54 + j * 0.36;
            const side = [[o, 0.82], [o, -0.82], [0.82, o], [-0.82, o]][i];
            chip.add(kit.mesh(new BoxGeometry(i < 2 ? 0.12 : 0.22, 0.05, i < 2 ? 0.22 : 0.12), C.yellow, { x: side[0], y: 0.04, z: side[1] }));
        }
    }
    g.add(place(chip, { x: -3.6, y: GROUND, z: 2.2, ry: 0.3 }));
    return g;
}

export function owndeskProps(kit: Kit, tex: Textures) {
    const g = new Group();
    const shot = tex.shot.OwnDesk;
    if (shot) g.add(place(screen(kit, shot.texture, shot.aspect, 5.6).group, { y: GROUND, z: -1.6 }));

    // A laptop and a phone, two of the devices OwnDesk connects.
    const laptop = new Group();
    laptop.add(kit.mesh(new BoxGeometry(1.5, 0.08, 1), "#c9ccd3", { y: 0.04 }));
    const lid = new Group();
    lid.add(kit.mesh(new BoxGeometry(1.5, 0.95, 0.06), "#c9ccd3", { y: 0.475 }));
    lid.add(kit.mesh(new BoxGeometry(1.36, 0.8, 0.02), kit.glow("#8fd0ff"), { y: 0.48, z: 0.035 }));
    place(lid, { y: 0.08, z: -0.5, rx: -0.25 });
    laptop.add(lid);
    g.add(place(laptop, { x: 2.8, y: GROUND, z: 1.7, ry: -0.4 }));

    const phone = new Group();
    phone.add(kit.mesh(new BoxGeometry(0.52, 1, 0.08), C.navy, { y: 0.5 }));
    phone.add(kit.mesh(new BoxGeometry(0.44, 0.86, 0.02), kit.glow("#a5f3c4"), { y: 0.5, z: 0.045 }));
    g.add(place(phone, { x: -2.6, y: GROUND, z: 1.9, rx: -0.2, ry: 0.4 }));
    return g;
}

export function ownspaceProps(kit: Kit, tex: Textures) {
    const g = new Group();
    const shot = tex.shot.OwnSpace;
    if (shot) g.add(place(screen(kit, shot.texture, shot.aspect, 5.4).group, { y: GROUND, z: -1.5 }));

    // A trash bin whose lid pops open now and then, with sparkles around it.
    const bin = new Group();
    bin.add(kit.mesh(new CylinderGeometry(0.5, 0.4, 1.1, 10), "#93a3b8", { y: 0.55 }));
    const lid = new Group();
    lid.add(kit.mesh(new CylinderGeometry(0.56, 0.56, 0.1, 10), "#7b8aa0", { x: 0.5 }));
    place(lid, { x: -0.5, y: 1.13 });
    bin.add(lid);
    g.add(place(bin, { x: 2.7, y: GROUND, z: 1.5 }));
    const sparkles: Mesh[] = [];
    for (let i = 0; i < 4; i++) {
        const s = kit.mesh(new OctahedronGeometry(0.13, 0), kit.glow("#fde68a"));
        s.castShadow = false;
        sparkles.push(s);
        g.add(s);
    }
    kit.tick((t) => {
        const open = Math.max(0, Math.sin(t * 1.2));
        lid.rotation.z = open ** 6 * 1.1;
        sparkles.forEach((s, i) => {
            const a = t * 1.4 + (i * Math.PI) / 2;
            s.position.set(2.7 + Math.cos(a) * 0.9, GROUND + 1.6 + Math.sin(t * 2 + i) * 0.3, 1.5 + Math.sin(a) * 0.9);
            s.rotation.y = t * 3;
        });
    });

    // Files sorted into tidy stacks, one color per kind.
    ["#8b5cf6", "#6366f1", "#14b8a6"].forEach((color, i) => {
        for (let j = 0; j < 3 - i; j++) {
            g.add(kit.mesh(new BoxGeometry(0.9, 0.14, 0.7), color, { x: -3.1 + i * 1.05, y: GROUND + 0.07 + j * 0.15, z: 1.5 }));
        }
    });
    return g;
}

export function accessifyProps(kit: Kit, tex: Textures) {
    const g = new Group();
    const shot = tex.shot.Accessify;
    if (shot) g.add(place(screen(kit, shot.texture, shot.aspect, 2.5, 0.6).group, { x: -1.7, y: GROUND, z: -1.2 }));

    // The accessibility symbol, turning slowly on a pole.
    const icon = new Group();
    const blue = "#2f6fed";
    icon.add(kit.mesh(new TorusGeometry(1.15, 0.13, 8, 32), blue));
    icon.add(kit.mesh(new CircleGeometry(1.05, 32), new MeshLambertMaterial({ color: "#e8f0ff", side: DoubleSide })));
    // The figure, in the same blue, standing on a pale disc.
    icon.add(kit.mesh(new SphereGeometry(0.2, 10, 8), blue, { y: 0.62, z: 0.02 }));
    icon.add(kit.mesh(new BoxGeometry(1.3, 0.15, 0.12), blue, { y: 0.26, z: 0.02 }));
    icon.add(kit.mesh(new BoxGeometry(0.22, 0.6, 0.12), blue, { y: -0.04, z: 0.02 }));
    for (const s of [-1, 1]) icon.add(kit.mesh(new BoxGeometry(0.15, 0.62, 0.12), blue, { x: s * 0.2, y: -0.55, z: 0.02, rz: s * 0.35 }));
    const pole = kit.mesh(new CylinderGeometry(0.08, 0.1, 1.9, 6), C.frame, { x: 2.1, y: GROUND + 0.95, z: 0.6 });
    g.add(pole);
    g.add(place(icon, { x: 2.1, y: GROUND + 3.05, z: 0.6 }));
    kit.tick((t) => {
        icon.rotation.y = Math.sin(t * 0.7) * 0.9;
    });
    return g;
}

export function harborProps(kit: Kit) {
    const g = new Group();
    // One stack of crates per npm package, as tall as its downloads.
    const shades = ["#c98b4e", "#b8783d", "#d9a066"];
    const stacks = [
        { x: -2.3, z: -0.8, n: 5 },
        { x: -0.6, z: -1.7, n: 3 },
        { x: 1.1, z: -1, n: 2 },
    ];
    let k = 0;
    for (const s of stacks) {
        for (let i = 0; i < s.n; i++) {
            const top = i === s.n - 1;
            g.add(kit.mesh(new BoxGeometry(0.95, 0.95, 0.95), top ? "#cb3837" : shades[k++ % 3], {
                x: s.x + Math.sin(k * 7.1) * 0.06,
                y: GROUND + 0.475 + i * 0.95,
                z: s.z,
                ry: Math.sin(k * 3.7) * 0.15,
            }));
        }
    }

    // A crane, swinging a crate gently.
    const crane = new Group();
    crane.add(kit.mesh(new BoxGeometry(0.3, 5, 0.3), C.yellow, { y: 2.5 }));
    const jib = new Group();
    jib.add(kit.mesh(new BoxGeometry(3.4, 0.24, 0.24), C.yellow, { x: -1.2 }));
    jib.add(kit.mesh(new BoxGeometry(0.6, 0.5, 0.5), C.navy, { x: 0.65, y: 0.05 }));
    const hook = new Group();
    hook.add(kit.mesh(new CylinderGeometry(0.02, 0.02, 1.6, 4), C.navy, { y: -0.8 }));
    hook.add(kit.mesh(new BoxGeometry(0.7, 0.7, 0.7), shades[0], { y: -1.95 }));
    place(hook, { x: -2.6 });
    jib.add(hook);
    place(jib, { y: 5 });
    crane.add(jib);
    g.add(place(crane, { x: 2.6, y: GROUND, z: 1.2 }));
    kit.tick((t) => {
        jib.rotation.y = Math.sin(t * 0.3) * 0.7 + 0.4;
        hook.rotation.z = Math.sin(t * 1.6) * 0.12;
        hook.rotation.x = Math.cos(t * 1.3) * 0.08;
    });

    // A coil of rope and a bollard.
    g.add(kit.mesh(new TorusGeometry(0.3, 0.1, 6, 12), "#d8c39a", { x: -2.6, y: GROUND + 0.1, z: 1.8, rx: Math.PI / 2 }));
    g.add(kit.mesh(new CylinderGeometry(0.18, 0.22, 0.5, 8), C.navy, { x: -1.6, y: GROUND + 0.25, z: 2.4 }));
    return g;
}

export function lighthouseProps(kit: Kit) {
    const g = new Group();
    const tower = new Group();
    const bands = 5;
    const height = 6;
    for (let i = 0; i < bands; i++) {
        const r0 = 1.1 - (i / bands) * 0.4;
        const r1 = 1.1 - ((i + 1) / bands) * 0.4;
        tower.add(kit.mesh(new CylinderGeometry(r1, r0, height / bands, 12), i % 2 ? C.red : C.white, { y: (i + 0.5) * (height / bands) }));
    }
    tower.add(kit.mesh(new CylinderGeometry(0.95, 0.95, 0.15, 12), C.navy, { y: height + 0.07 }));
    tower.add(kit.mesh(new CylinderGeometry(0.55, 0.55, 0.85, 8), kit.glow("#ffe7a0"), { y: height + 0.57 }));
    tower.add(kit.mesh(new ConeGeometry(0.75, 0.75, 8), C.red, { y: height + 1.37 }));
    tower.add(kit.mesh(new SphereGeometry(0.1, 6, 4), C.navy, { y: height + 1.8 }));

    // Two beams sweeping round, faint by day and bright at night.
    const beam = new Group();
    // Each beam fades out along its length (vertex alpha), so a beam
    // swinging towards the camera never washes over the island.
    const beamMat = new MeshBasicMaterial({ color: "#fff2c2", vertexColors: true, transparent: true, opacity: 0.08, depthWrite: false });
    for (const a of [0, Math.PI]) {
        const geo = new ConeGeometry(1.4, 13, 16, 4, true);
        geo.translate(0, -6.5, 0);
        geo.rotateZ(Math.PI / 2);
        const pos = geo.attributes.position;
        const rgba: number[] = [];
        for (let i = 0; i < pos.count; i++) rgba.push(1, 1, 1, Math.pow(1 - Math.min(pos.getX(i) / 13, 1), 1.6));
        geo.setAttribute("color", new Float32BufferAttribute(rgba, 4));
        const cone = new Mesh(geo, beamMat);
        cone.rotation.y = a;
        cone.renderOrder = 3;
        beam.add(cone);
    }
    place(beam, { y: height + 0.57 });
    tower.add(beam);
    kit.tick((t) => {
        beam.rotation.y = t * 0.8;
    });
    g.add(place(tower, { x: 0.6, y: GROUND, z: -0.6 }));
    g.add(place(hut(kit, "#eae2d0", "#457b9d"), { x: -2.3, y: GROUND, z: 1.3, s: 0.75, ry: 0.3 }));
    return { group: g, beam: beamMat };
}

export function postProps(kit: Kit) {
    const g = new Group();
    // A small post office.
    const office = new Group();
    office.add(kit.mesh(new BoxGeometry(2.3, 1.6, 1.8), "#f1e3c8", { y: 0.8 }));
    office.add(kit.mesh(new BoxGeometry(2.6, 0.24, 2.1), "#457b9d", { y: 1.72 }));
    office.add(kit.mesh(new BoxGeometry(0.6, 0.95, 0.06), C.woodDark, { y: 0.47, z: 0.91 }));
    office.add(kit.mesh(new BoxGeometry(1.1, 0.3, 0.06), kit.glow(C.lamp), { y: 1.3, z: 0.91 }));
    g.add(place(office, { x: -1.6, y: GROUND, z: -1.3 }));

    // A mailbox whose flag goes up once you have visited.
    const box = new Group();
    box.add(kit.mesh(new BoxGeometry(0.16, 1.15, 0.16), C.woodDark, { y: 0.575 }));
    box.add(kit.mesh(new BoxGeometry(0.7, 0.4, 1), C.red, { y: 1.35 }));
    box.add(kit.mesh(new CylinderGeometry(0.35, 0.35, 1, 12), C.red, { y: 1.55, rx: Math.PI / 2 }));
    const flag = new Group();
    flag.add(kit.mesh(new BoxGeometry(0.05, 0.55, 0.05), C.yellow, { y: 0.27 }));
    flag.add(kit.mesh(new BoxGeometry(0.04, 0.22, 0.3), C.yellow, { y: 0.45, z: 0.15 }));
    place(flag, { x: 0.38, y: 1.35, z: 0.2, rx: Math.PI / 2 });
    box.add(flag);
    g.add(place(box, { x: 1.6, y: GROUND, z: 0.6, ry: -0.5 }));

    // Letters drifting up out of it.
    const letters: Mesh[] = [];
    for (let i = 0; i < 3; i++) {
        const letter = kit.mesh(new BoxGeometry(0.5, 0.02, 0.34), C.white);
        letter.castShadow = false;
        letters.push(letter);
        g.add(letter);
    }
    const state = { raised: 0, target: 0 };
    kit.tick((t, dt) => {
        state.raised += (state.target - state.raised) * Math.min(1, dt * 4);
        flag.rotation.x = (Math.PI / 2) * (1 - state.raised);
        letters.forEach((l, i) => {
            const p = (t * 0.25 + i / 3) % 1;
            l.position.set(1.6 + Math.sin(p * 9 + i) * 0.4, GROUND + 2 + p * 3, 0.6 + Math.cos(p * 7 + i) * 0.3);
            l.rotation.set(Math.sin(p * 6) * 0.5, p * 4, Math.cos(p * 5) * 0.4);
            l.scale.setScalar(Math.sin(p * Math.PI));
        });
    });
    return { group: g, raiseFlag: () => (state.target = 1) };
}

// ─── Things on the water ──────────────────────────────────────────────────────
export function buoy(kit: Kit, color: string) {
    const g = new Group();
    g.add(kit.mesh(new CylinderGeometry(0.4, 0.48, 0.5, 10), color, { y: 0.1 }));
    g.add(kit.mesh(new CylinderGeometry(0.3, 0.4, 0.3, 10), C.white, { y: 0.5 }));
    g.add(kit.mesh(new ConeGeometry(0.3, 0.5, 10), color, { y: 0.9 }));
    g.add(kit.mesh(new SphereGeometry(0.1, 6, 4), kit.glow(C.lamp), { y: 1.2 }));
    return g;
}

export function bird(kit: Kit) {
    const g = new Group();
    g.add(kit.mesh(new BoxGeometry(0.16, 0.12, 0.6), C.white));
    g.add(kit.mesh(new ConeGeometry(0.05, 0.16, 4), C.yellow, { z: -0.36, rx: -Math.PI / 2 }));
    const wings: Group[] = [];
    for (const s of [-1, 1]) {
        const w = new Group();
        w.add(kit.mesh(new BoxGeometry(0.75, 0.03, 0.26), C.white, { x: s * 0.375 }));
        place(w, { x: s * 0.08 });
        wings.push(w);
        g.add(w);
    }
    return { group: g, wings };
}

// The player's tugboat. It faces -z; the waterline is at y = 0. Below the
// waterline (visible in the clear shallows) are a dark keel, the propeller and
// the rudder; above it, tyre fenders, a mast, navigation lights (red to port,
// green to starboard) and a searchlight for the night.
export function tugboat(kit: Kit) {
    const g = new Group();
    const outline = new Shape();
    outline.moveTo(-0.55, -1.15);
    outline.lineTo(0.55, -1.15);
    outline.lineTo(0.62, 0.2);
    outline.lineTo(0.36, 0.95);
    outline.lineTo(0, 1.4);
    outline.lineTo(-0.36, 0.95);
    outline.lineTo(-0.62, 0.2);
    outline.closePath();
    const hull = (depth: number, scale: number) => {
        const geo = new ExtrudeGeometry(outline, { depth, bevelEnabled: false });
        geo.scale(scale, scale, 1);
        geo.rotateX(-Math.PI / 2);
        return geo;
    };
    g.add(kit.mesh(hull(0.24, 0.82), "#7a2b38", { y: -0.52 }));
    g.add(kit.mesh(hull(0.34, 1), C.coral, { y: -0.3 }));
    g.add(kit.mesh(hull(0.16, 1.04), C.white, { y: 0.04 }));
    // A rail of tyres along each side, and a rope bumper on the bow.
    for (const x of [-0.64, 0.64]) {
        for (const z of [-0.45, 0.2, 0.75]) g.add(kit.mesh(new TorusGeometry(0.11, 0.05, 6, 10), "#2b2d36", { x: x * (z > 0.5 ? 0.92 : 1), y: 0.02, z, ry: Math.PI / 2 }));
    }
    g.add(kit.mesh(new CylinderGeometry(0.13, 0.13, 0.16, 8), "#c9a46a", { y: 0.06, z: -1.36 }));

    // Cabin, roof and lit windows.
    g.add(kit.mesh(new BoxGeometry(0.78, 0.6, 0.85), C.white, { y: 0.5, z: 0.25 }));
    g.add(kit.mesh(new BoxGeometry(0.94, 0.1, 1.02), C.teal, { y: 0.85, z: 0.25 }));
    const windows = kit.glow("#ffe9b0");
    g.add(kit.mesh(new BoxGeometry(0.6, 0.2, 0.02), windows, { y: 0.58, z: -0.18 }));
    for (const s of [-1, 1]) g.add(kit.mesh(new BoxGeometry(0.02, 0.2, 0.5), windows, { x: s * 0.4, y: 0.58, z: 0.25 }));
    g.add(kit.mesh(new TorusGeometry(0.16, 0.05, 6, 12), "#f97316", { x: 0.41, y: 0.45, z: 0.4, ry: Math.PI / 2 }));
    // A crate on the stern deck.
    g.add(kit.mesh(new BoxGeometry(0.32, 0.26, 0.28), C.wood, { x: -0.18, y: 0.33, z: 0.98, ry: 0.2 }));

    const chimney = new Group();
    chimney.add(kit.mesh(new CylinderGeometry(0.12, 0.14, 0.5, 8), C.yellow, { y: 0.25 }));
    chimney.add(kit.mesh(new CylinderGeometry(0.125, 0.125, 0.1, 8), C.navy, { y: 0.52 }));
    place(chimney, { y: 0.9, z: 0.5 });
    g.add(chimney);

    // Mast with a white light on top, and the navigation lights on the roof.
    g.add(kit.mesh(new CylinderGeometry(0.025, 0.03, 0.62, 5), C.navy, { y: 1.2, z: 0.02 }));
    g.add(kit.mesh(new SphereGeometry(0.06, 6, 4), kit.glow("#fff8e0"), { y: 1.53, z: 0.02 }));
    g.add(kit.mesh(new BoxGeometry(0.08, 0.08, 0.1), kit.glow("#ff4d4d"), { x: -0.45, y: 0.94, z: -0.12 }));
    g.add(kit.mesh(new BoxGeometry(0.08, 0.08, 0.1), kit.glow("#3ddc84"), { x: 0.45, y: 0.94, z: -0.12 }));

    // A flag at the stern, streaming back in the wind.
    g.add(kit.mesh(new CylinderGeometry(0.02, 0.02, 0.7, 4), C.navy, { y: 0.55, z: 1.12 }));
    const flagGeo = new PlaneGeometry(0.36, 0.22, 4, 1);
    flagGeo.rotateY(Math.PI / 2);
    flagGeo.translate(0, 0, 0.18);
    const flag = new Mesh(flagGeo, new MeshLambertMaterial({ color: C.coral, side: DoubleSide, flatShading: true }));
    place(flag, { y: 0.8, z: 1.12 });
    g.add(flag);

    // Propeller and rudder, under the stern.
    const propeller = new Group();
    for (let i = 0; i < 3; i++) {
        const blade = new Group();
        blade.add(kit.mesh(new BoxGeometry(0.05, 0.2, 0.06), "#c9a227", { y: 0.1, ry: 0.5 }));
        blade.rotation.z = (i / 3) * Math.PI * 2;
        propeller.add(blade);
    }
    propeller.add(kit.mesh(new SphereGeometry(0.05, 6, 4), "#c9a227"));
    place(propeller, { y: -0.42, z: 1.02 });
    g.add(propeller);
    const rudder = new Group();
    rudder.add(kit.mesh(new BoxGeometry(0.03, 0.32, 0.22), "#3a3d46", { y: -0.04, z: 0.11 }));
    place(rudder, { y: -0.36, z: 1.12 });
    g.add(rudder);

    // Searchlight: a lamp on the roof, a cone of light ahead and a pool of
    // light on the water. Invisible by day.
    g.add(kit.mesh(new CylinderGeometry(0.07, 0.09, 0.12, 8), kit.glow("#fff2c2"), { y: 0.97, z: -0.2, rx: Math.PI / 2 }));
    const lightMat = new MeshBasicMaterial({ color: "#fff2c2", vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending });
    const coneGeo = new ConeGeometry(1.1, 7, 14, 3, true);
    coneGeo.translate(0, -3.5, 0);
    coneGeo.rotateX(Math.PI / 2);
    const cpos = coneGeo.attributes.position;
    const rgba: number[] = [];
    for (let i = 0; i < cpos.count; i++) rgba.push(1, 1, 1, Math.pow(1 - Math.min(-cpos.getZ(i) / 7, 1), 1.5));
    coneGeo.setAttribute("color", new Float32BufferAttribute(rgba, 4));
    const cone = new Mesh(coneGeo, lightMat);
    place(cone, { y: 0.97, z: -0.25, rx: -0.13 });
    cone.renderOrder = 3;
    g.add(cone);
    // Bright in the middle, fading to nothing at the rim.
    const poolMat = new MeshBasicMaterial({ color: "#fff2c2", vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending });
    const poolGeo = new CircleGeometry(1.5, 20);
    const ppos = poolGeo.attributes.position;
    const poolAlpha: number[] = [];
    for (let i = 0; i < ppos.count; i++) poolAlpha.push(1, 1, 1, 1 - Math.min(1, Math.hypot(ppos.getX(i), ppos.getY(i)) / 1.5));
    poolGeo.setAttribute("color", new Float32BufferAttribute(poolAlpha, 4));
    const pool = new Mesh(poolGeo, poolMat);
    place(pool, { y: 0.06, z: -5.2, rx: -Math.PI / 2, sy: 1.6 });
    pool.renderOrder = 3;
    g.add(pool);

    // The pool is returned on its own: the world lays it on the water, not the boat.
    return { group: g, chimney, flag, propeller, rudder, light: { cone: lightMat, pool: poolMat }, pool };
}
