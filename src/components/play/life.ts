// Life under and above the water of /play: schools of fish around the islands
// that scatter when the boat cuts through them, fish that leap ahead of the
// bow, and a pair of dolphins that sometimes ride alongside at full speed.
//
// Everything moves in plain arrays and one shared Object3D, with no
// allocations per frame. The world (world.ts) owns the sea; it passes in how
// high the water is, where the floor is and how to make a splash.
import {
    Color,
    ConeGeometry,
    DynamicDrawUsage,
    ExtrudeGeometry,
    Group,
    InstancedBufferAttribute,
    InstancedMesh,
    MeshLambertMaterial,
    Object3D,
    Shape,
    SphereGeometry,
    type Scene,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { islands, type Island, type IslandId } from "./islands";
import { random, type Kit } from "./props";

export interface SeaContext {
    scene: Scene;
    kit: Kit;
    reducedMotion: boolean;
    // Water surface height at (x, z) right now, waves included.
    seaHeight(x: number, z: number): number;
    // y of the sea floor or land at (x, z): -4 in the open sea, rising to ~-0.3 at a beach.
    floorAt(x: number, z: number): number;
    // Distance from an island's center to its waterline in the direction of (x, z) (world coords).
    shoreRadius(island: Island, x: number, z: number): number;
    // White water: a foam ring, spray and a splash sound. strength 0..1.
    splash(x: number, z: number, strength: number): void;
}

export interface BoatState {
    x: number;
    z: number;
    heading: number;
    speed: number;
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

// ─── Schools ──────────────────────────────────────────────────────────────────
const SCHOOLS: { island: IslandId; palette: string[] }[] = [
    { island: "home", palette: ["#f4a261", "#f6bd60", "#e9894f"] },
    { island: "ideeza", palette: ["#4cc9f0", "#4895ef", "#2ab7a9"] },
    { island: "ownspace", palette: ["#ffd166", "#f9c74f", "#ffe08a"] },
    { island: "harbor", palette: ["#dfe6ee", "#b9c3cd", "#f1f5f9"] },
    { island: "post", palette: ["#ff8c61", "#ffd166", "#3ddbb0"] },
];
const JUMPERS = 3;
const FLEE_RADIUS = 4.5;
// Fish keep this far under the surface, so they read as shapes in the water.
const FISH_TOP = -0.45;

// A small low-poly fish, 0.55 long, facing -z: a body, a forked tail and a
// dorsal fin, merged into one geometry so a single draw call holds them all.
function fishGeometry() {
    const body = new SphereGeometry(1, 7, 5).toNonIndexed();
    body.scale(0.085, 0.115, 0.22);
    body.translate(0, 0, -0.04);

    // Flat shapes drawn in (u = back along z, v = up), extruded a little for
    // thickness, then turned so u runs along +z and the thickness along x.
    const fin = (points: [number, number][], depth: number, z: number, y: number) => {
        const shape = new Shape();
        shape.moveTo(points[0][0], points[0][1]);
        for (const [u, v] of points.slice(1)) shape.lineTo(u, v);
        shape.closePath();
        const geo = new ExtrudeGeometry(shape, { depth, bevelEnabled: false });
        geo.rotateY(-Math.PI / 2);
        geo.translate(depth / 2, y, z);
        geo.clearGroups();
        return geo;
    };
    const tail = fin([[0, 0], [0.16, 0.12], [0.12, 0], [0.16, -0.12]], 0.02, 0.16, 0);
    const dorsal = fin([[-0.07, 0], [0.08, 0], [0.11, 0.08]], 0.015, -0.02, 0.09);
    const merged = mergeGeometries([body, tail, dorsal]);
    for (const g of [body, tail, dorsal]) g.dispose();
    return merged;
}

// Flat-shaded fish whose tails wave from side to side. aSwim is each fish's
// swim phase, advanced faster when it hurries.
function fishMaterial() {
    const material = new MeshLambertMaterial({ color: "#ffffff", flatShading: true });
    material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
            .replace("#include <common>", "#include <common>\nattribute float aSwim;")
            .replace(
                "#include <begin_vertex>",
                /* glsl */ `#include <begin_vertex>
    float bend = smoothstep(-0.12, 0.42, transformed.z);
    transformed.x += sin(aSwim - transformed.z * 10.0) * 0.07 * bend + sin(aSwim) * 0.008;`,
            );
    };
    material.customProgramCacheKey = () => "play-fish-swim";
    return material;
}

interface School {
    island: Island;
    palette: string[];
    first: number;
    count: number;
    angle: number;
    dir: number;
    dist: number;
    phase: number;
    cx: number;
    cy: number;
    cz: number;
    vx: number;
    vz: number;
}

interface Jumper {
    index: number;
    active: boolean;
    t: number;
    started: boolean;
    x: number;
    z: number;
    dx: number;
    dz: number;
    length: number;
    height: number;
    duration: number;
}

// ─── Dolphins ─────────────────────────────────────────────────────────────────
interface Dolphin {
    group: Group;
    flukes: Group;
    side: number;
    x: number;
    y: number;
    z: number;
    vx: number;
    vz: number;
    yaw: number;
    pitch: number;
    leapIn: number;
    leapT: number;
    leapHeight: number;
    leaping: boolean;
    above: boolean;
    phase: number;
}

type PodState = "away" | "arriving" | "escort" | "leaving";

// Just under the surface, so the dorsal fin cuts through the water between leaps.
const DOLPHIN_DEPTH = -0.5;
const LEAP_TIME = 0.9;

function dolphin(kit: Kit) {
    const top = "#7d8ca3";
    const belly = "#dfe5ec";
    const g = new Group();
    g.add(kit.mesh(new SphereGeometry(1, 9, 6), top, { sx: 0.28, sy: 0.3, sz: 0.8 }));
    g.add(kit.mesh(new SphereGeometry(1, 8, 5), belly, { y: -0.1, z: -0.05, sx: 0.24, sy: 0.2, sz: 0.66 }));
    // Beak, pointing forward (-z).
    const beak = new ConeGeometry(0.075, 0.3, 6);
    beak.rotateX(-Math.PI / 2);
    g.add(kit.mesh(beak, "#a9b5c6", { y: -0.05, z: -0.9 }));
    // Dorsal fin, swept back.
    g.add(kit.mesh(new ConeGeometry(0.13, 0.4, 4), top, { y: 0.34, z: 0.1, rx: 0.55, sx: 0.22 }));
    // Pectoral fins, out and back.
    for (const s of [-1, 1]) {
        g.add(kit.mesh(new ConeGeometry(0.07, 0.34, 4), top, { x: s * 0.24, y: -0.16, z: -0.25, rz: s * 1.9, ry: s * 0.5, sz: 0.3 }));
    }
    // The tail stock and flukes beat up and down from a pivot behind the body.
    const flukes = new Group();
    flukes.position.set(0, 0, 0.55);
    const stock = new ConeGeometry(0.17, 0.62, 6);
    stock.rotateX(Math.PI / 2);
    flukes.add(kit.mesh(stock, top, { z: 0.28, sx: 0.9, sy: 0.75 }));
    const shape = new Shape();
    shape.moveTo(0, -0.05);
    shape.lineTo(0.34, 0.16);
    shape.lineTo(0.27, 0.21);
    shape.lineTo(0, 0.09);
    shape.lineTo(-0.27, 0.21);
    shape.lineTo(-0.34, 0.16);
    shape.closePath();
    const fluke = new ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false });
    fluke.rotateX(Math.PI / 2);
    fluke.translate(0, 0.02, 0);
    flukes.add(kit.mesh(fluke, top, { z: 0.56 }));
    g.add(flukes);
    g.rotation.order = "YXZ";
    g.visible = false;
    return { group: g, flukes };
}

// ─── Sea life ─────────────────────────────────────────────────────────────────
export class SeaLife {
    private readonly ctx: SeaContext;
    private readonly calm: boolean;
    private readonly dummy = new Object3D();

    // Fish: schools first, then the leaping fish, all in one instanced mesh.
    private readonly fish: InstancedMesh;
    private readonly swim: InstancedBufferAttribute;
    private readonly schools: School[] = [];
    private readonly schoolCount: number;
    private readonly pos: Float32Array;
    private readonly vel: Float32Array;
    private readonly offset: Float32Array;
    private readonly look: Float32Array;
    private readonly size: Float32Array;
    private readonly flee: Float32Array;

    private readonly jumpers: Jumper[] = [];
    private nextJump = 5;

    private readonly dolphins: Dolphin[] = [];
    private pod: PodState = "away";
    private podTime = 0;
    private playTime = 0;
    private podAllowedAt = 10;
    private fastFor = 0;
    private slowFor = 0;

    constructor(ctx: SeaContext) {
        this.ctx = ctx;
        this.calm = ctx.reducedMotion;
        const rand = random(7331);

        // Lay out the schools and count the fish.
        let total = 0;
        for (const s of SCHOOLS) {
            const island = islands.find((i) => i.id === s.island);
            if (!island) continue;
            const count = 9 + Math.floor(rand() * 6);
            const angle = rand() * Math.PI * 2;
            this.schools.push({
                island,
                palette: s.palette,
                first: total,
                count,
                angle,
                dir: rand() > 0.5 ? 1 : -1,
                dist: 2.5 + rand() * 2,
                phase: rand() * 6,
                cx: 0,
                cy: -1,
                cz: 0,
                vx: 0,
                vz: 0,
            });
            total += count;
        }
        this.schoolCount = total;
        const count = total + JUMPERS;

        this.pos = new Float32Array(count * 3);
        this.vel = new Float32Array(count * 3);
        this.offset = new Float32Array(count * 3);
        this.look = new Float32Array(count * 2);
        this.size = new Float32Array(count);
        this.flee = new Float32Array(count);

        const geometry = fishGeometry();
        this.swim = new InstancedBufferAttribute(new Float32Array(count), 1);
        this.swim.setUsage(DynamicDrawUsage);
        geometry.setAttribute("aSwim", this.swim);
        this.fish = new InstancedMesh(geometry, fishMaterial(), count);
        this.fish.instanceMatrix.setUsage(DynamicDrawUsage);
        // The fish roam far from where the mesh's bounds were first measured.
        this.fish.frustumCulled = false;

        const color = new Color();
        for (const s of this.schools) {
            this.placeSchool(s, 0);
            for (let k = 0; k < s.count; k++) {
                const i = s.first + k;
                // Each fish keeps its own spot in the school, in a loose flattened ball.
                const a = rand() * Math.PI * 2;
                const r = 0.35 + rand() * 1.1;
                this.offset[i * 3] = Math.cos(a) * r;
                this.offset[i * 3 + 1] = (rand() - 0.5) * 0.5;
                this.offset[i * 3 + 2] = Math.sin(a) * r;
                this.pos[i * 3] = s.cx + this.offset[i * 3];
                this.pos[i * 3 + 1] = s.cy + this.offset[i * 3 + 1];
                this.pos[i * 3 + 2] = s.cz + this.offset[i * 3 + 2];
                this.look[i * 2] = rand() * Math.PI * 2;
                this.size[i] = 0.85 + rand() * 0.3;
                this.swim.setX(i, rand() * 10);
                this.fish.setColorAt(i, color.set(s.palette[k % s.palette.length]));
            }
        }
        for (let j = 0; j < JUMPERS; j++) {
            const index = total + j;
            this.size[index] = 1.5;
            this.fish.setColorAt(index, color.set(j === 1 ? "#f4a261" : "#d8dee6"));
            this.jumpers.push({ index, active: false, t: 0, started: false, x: 0, z: 0, dx: 0, dz: 0, length: 0, height: 0, duration: 1 });
            this.hide(index);
        }
        if (this.fish.instanceColor) this.fish.instanceColor.needsUpdate = true;
        ctx.scene.add(this.fish);

        if (!this.calm) {
            for (const side of [-1, 1]) {
                const d = dolphin(ctx.kit);
                ctx.scene.add(d.group);
                this.dolphins.push({
                    ...d,
                    side,
                    x: 0,
                    y: DOLPHIN_DEPTH,
                    z: 0,
                    vx: 0,
                    vz: 0,
                    yaw: 0,
                    pitch: 0,
                    leapIn: 0,
                    leapT: 0,
                    leapHeight: 1.2,
                    leaping: false,
                    above: false,
                    phase: rand() * 6,
                });
            }
        }
    }

    update(t: number, dt: number, boat: BoatState) {
        this.playTime += dt;
        this.updateSchools(t, dt, boat);
        this.updateJumpers(dt, boat);
        this.updateDolphins(t, dt, boat);
        this.fish.instanceMatrix.needsUpdate = true;
        this.swim.needsUpdate = true;
    }

    // ─── Schools ──────────────────────────────────────────────────────────────
    // Moves a school's center round its island, just off the shore, rising and
    // falling a little with the depth.
    private placeSchool(s: School, t: number) {
        const { island } = s;
        const px = island.x + Math.sin(s.angle) * island.r;
        const pz = island.z + Math.cos(s.angle) * island.r;
        const shore = this.ctx.shoreRadius(island, px, pz);
        const d = shore + s.dist + Math.sin(t * 0.31 + s.phase) * 0.8;
        s.cx = island.x + Math.sin(s.angle) * d;
        s.cz = island.z + Math.cos(s.angle) * d;
        const floor = this.ctx.floorAt(s.cx, s.cz);
        s.cy = clamp(-1.05 + Math.sin(t * 0.47 + s.phase) * 0.3, Math.min(floor + 0.55, -0.6), -0.6);
    }

    private updateSchools(t: number, dt: number, boat: BoatState) {
        const { pos, vel, offset, look, size, flee } = this;
        const calm = this.calm;
        const cruise = calm ? 0.9 : 1.5;
        const burst = calm ? 2.6 : 6;
        const orbitSpeed = calm ? 0.7 : 1.2;
        // The boat's sideways direction, so scared fish scatter off its path.
        const fx = -Math.sin(boat.heading);
        const fz = -Math.cos(boat.heading);
        const rx = -fz;
        const rz = fx;

        for (const s of this.schools) {
            const ox = s.cx;
            const oz = s.cz;
            const orbit = s.island.r + s.dist + 1;
            s.angle += (s.dir * orbitSpeed * dt) / orbit;
            this.placeSchool(s, t);
            s.vx = (s.cx - ox) / Math.max(dt, 1e-4);
            s.vz = (s.cz - oz) / Math.max(dt, 1e-4);

            for (let k = 0; k < s.count; k++) {
                const i = s.first + k;
                const i3 = i * 3;
                let x = pos[i3];
                let y = pos[i3 + 1];
                let z = pos[i3 + 2];

                // Swim toward its spot in the school, carried along with it.
                const scared = flee[i] > 0;
                const pull = scared ? 0.35 : 1.1;
                let dvx = s.vx + (s.cx + offset[i3] - x) * pull;
                let dvy = (s.cy + offset[i3 + 1] - y) * pull;
                let dvz = s.vz + (s.cz + offset[i3 + 2] - z) * pull;

                // Keep a little room from schoolmates.
                for (let m = 0; m < s.count; m++) {
                    if (m === k) continue;
                    const j3 = (s.first + m) * 3;
                    const qx = x - pos[j3];
                    const qy = y - pos[j3 + 1];
                    const qz = z - pos[j3 + 2];
                    const q2 = qx * qx + qy * qy + qz * qz;
                    if (q2 > 0.2 || q2 < 1e-6) continue;
                    const q = Math.sqrt(q2);
                    const push = ((0.45 - q) / 0.45) * 2.2;
                    dvx += (qx / q) * push;
                    dvy += (qy / q) * push * 0.5;
                    dvz += (qz / q) * push;
                }

                const limit = scared ? burst : cruise;
                const dl = Math.hypot(dvx, dvy, dvz);
                if (dl > limit) {
                    dvx *= limit / dl;
                    dvy *= limit / dl;
                    dvz *= limit / dl;
                }
                const k1 = damp(scared ? 5 : 2.4, dt);
                let vx = vel[i3] + (dvx - vel[i3]) * k1;
                let vy = vel[i3 + 1] + (dvy - vel[i3 + 1]) * k1;
                let vz = vel[i3 + 2] + (dvz - vel[i3 + 2]) * k1;

                // The boat scares them: a hard kick away and to the side.
                const bx = x - boat.x;
                const bz = z - boat.z;
                const bd = Math.hypot(bx, bz);
                if (bd < FLEE_RADIUS && bd > 1e-4) {
                    const ax = bx / bd;
                    const az = bz / bd;
                    const side = ax * rx + az * rz >= 0 ? 1 : -1;
                    const kick = (1 - bd / FLEE_RADIUS) * (calm ? 14 : 46) * dt;
                    vx += (ax + rx * side * 0.6) * kick;
                    vz += (az + rz * side * 0.6) * kick;
                    vy -= kick * 0.15;
                    flee[i] = calm ? 0.8 : 1.4;
                } else if (flee[i] > 0) {
                    flee[i] = Math.max(0, flee[i] - dt);
                }
                const vl = Math.hypot(vx, vy, vz);
                if (vl > burst) {
                    vx *= burst / vl;
                    vy *= burst / vl;
                    vz *= burst / vl;
                }

                x += vx * dt;
                y += vy * dt;
                z += vz * dt;

                // Stay off the beach and between the floor and the surface.
                const island = s.island;
                const sx = x - island.x;
                const sz = z - island.z;
                const sd = Math.hypot(sx, sz);
                const min = this.ctx.shoreRadius(island, x, z) + 0.8;
                if (sd < min && sd > 1e-4) {
                    const nx = sx / sd;
                    const nz = sz / sd;
                    x = island.x + nx * min;
                    z = island.z + nz * min;
                    const into = vx * nx + vz * nz;
                    if (into < 0) {
                        vx -= into * nx;
                        vz -= into * nz;
                    }
                }
                const low = this.ctx.floorAt(x, z) + 0.3;
                const yClamped = clamp(y, Math.min(low, FISH_TOP), FISH_TOP);
                if (yClamped !== y) {
                    y = yClamped;
                    vy = 0;
                }

                pos[i3] = x;
                pos[i3 + 1] = y;
                pos[i3 + 2] = z;
                vel[i3] = vx;
                vel[i3 + 1] = vy;
                vel[i3 + 2] = vz;

                // Turn to face where it swims, nose up or down a touch.
                const hs = Math.hypot(vx, vz);
                if (hs > 0.05) look[i * 2] += wrap(Math.atan2(-vx, -vz) - look[i * 2]) * damp(scared ? 10 : 5, dt);
                look[i * 2 + 1] += (clamp(Math.atan2(vy, Math.max(hs, 0.3)), -0.5, 0.5) - look[i * 2 + 1]) * damp(5, dt);
                this.swim.setX(i, this.swim.getX(i) + dt * (4 + hs * 5));

                this.dummy.position.set(x, y, z);
                this.dummy.rotation.set(look[i * 2 + 1], look[i * 2], 0, "YXZ");
                this.dummy.scale.setScalar(size[i]);
                this.dummy.updateMatrix();
                this.fish.setMatrixAt(i, this.dummy.matrix);
            }
        }
    }

    private hide(index: number) {
        this.dummy.position.set(0, -50, 0);
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.fish.setMatrixAt(index, this.dummy.matrix);
    }

    // ─── Leaping fish ─────────────────────────────────────────────────────────
    private updateJumpers(dt: number, boat: BoatState) {
        if (this.calm) return;
        let anyActive = false;
        for (const j of this.jumpers) anyActive ||= j.active;
        if (!anyActive) {
            this.nextJump -= dt;
            if (this.nextJump <= 0 && boat.speed > 1) this.launch(boat);
        }
        for (const j of this.jumpers) {
            if (!j.active) {
                this.hide(j.index);
                continue;
            }
            j.t += dt;
            if (j.t < 0) {
                this.hide(j.index);
                continue;
            }
            if (!j.started) {
                j.started = true;
                this.ctx.splash(j.x, j.z, 0.35);
            }
            const k = j.t / j.duration;
            if (k >= 1) {
                j.active = false;
                this.ctx.splash(j.x + j.dx * j.length, j.z + j.dz * j.length, 0.5);
                this.hide(j.index);
                continue;
            }
            const x = j.x + j.dx * j.length * k;
            const z = j.z + j.dz * j.length * k;
            const y = this.ctx.seaHeight(x, z) + Math.sin(k * Math.PI) * j.height - 0.25;
            // Nose follows the arc: up on the way out, down on the way in.
            const pitch = Math.atan2(Math.cos(k * Math.PI) * Math.PI * j.height, j.length);
            this.swim.setX(j.index, this.swim.getX(j.index) + dt * 14);
            this.dummy.position.set(x, y, z);
            this.dummy.rotation.set(pitch, Math.atan2(-j.dx, -j.dz), 0, "YXZ");
            this.dummy.scale.setScalar(this.size[j.index]);
            this.dummy.updateMatrix();
            this.fish.setMatrixAt(j.index, this.dummy.matrix);
        }
    }

    // Picks a spot ahead of or beside the boat in deep enough water, and sends
    // up one fish, or now and then three in a row.
    private launch(boat: BoatState) {
        this.nextJump = 4 + Math.random() * 5;
        const fx = -Math.sin(boat.heading);
        const fz = -Math.cos(boat.heading);
        const ahead = 6 + Math.random() * 6;
        const side = (Math.random() - 0.5) * 9;
        const x = boat.x + fx * ahead - fz * side;
        const z = boat.z + fz * ahead + fx * side;
        if (this.ctx.floorAt(x, z) > -1.2) return;
        const a = Math.random() * Math.PI * 2;
        const dx = Math.sin(a);
        const dz = Math.cos(a);
        const trio = Math.random() < 1 / 3;
        const length = 2.4 + Math.random() * 0.8;
        const height = 1.3 + Math.random() * 0.6;
        const duration = 0.95 + Math.random() * 0.15;
        for (let n = 0; n < (trio ? JUMPERS : 1); n++) {
            const j = this.jumpers[n];
            // Side by side on parallel arcs, each a beat behind the last.
            const lateral = trio ? (n - 1) * 0.6 : 0;
            Object.assign(j, {
                active: true,
                t: -n * 0.22,
                started: false,
                x: x - dz * lateral - dx * n * 0.3,
                z: z + dx * lateral - dz * n * 0.3,
                dx,
                dz,
                length: length * (1 - n * 0.06),
                height: height * (1 - n * 0.08),
                duration,
            });
        }
    }

    // ─── Dolphins ─────────────────────────────────────────────────────────────
    private openWater(x: number, z: number, margin: number) {
        if (this.ctx.floorAt(x, z) > -2.5) return false;
        for (const i of islands) if (Math.hypot(x - i.x, z - i.z) < i.r + margin) return false;
        return true;
    }

    private updateDolphins(t: number, dt: number, boat: BoatState) {
        if (!this.dolphins.length) return;
        this.fastFor = boat.speed > 5.5 ? this.fastFor + dt : 0;
        this.slowFor = boat.speed < 3 ? this.slowFor + dt : 0;
        this.podTime += dt;

        const fx = -Math.sin(boat.heading);
        const fz = -Math.cos(boat.heading);
        const rx = -fz;
        const rz = fx;
        const bvx = fx * boat.speed;
        const bvz = fz * boat.speed;

        if (this.pod === "away") {
            if (this.playTime >= this.podAllowedAt && this.fastFor >= 2 && this.openWater(boat.x, boat.z, 7)) {
                // They come up from behind, one on each side.
                this.pod = "arriving";
                this.podTime = 0;
                for (const d of this.dolphins) {
                    d.x = boat.x - fx * 9 + rx * d.side * 2.5;
                    d.z = boat.z - fz * 9 + rz * d.side * 2.5;
                    d.y = DOLPHIN_DEPTH - 0.3;
                    d.vx = bvx;
                    d.vz = bvz;
                    d.yaw = boat.heading;
                    d.pitch = 0;
                    d.leaping = false;
                    d.above = false;
                    d.leapIn = d.side < 0 ? 0.5 : 1.4;
                    d.group.visible = true;
                }
            }
            return;
        }

        if (this.pod === "arriving" || this.pod === "escort") {
            let nearIsland = false;
            for (const i of islands) nearIsland ||= Math.hypot(boat.x - i.x, boat.z - i.z) < i.r + 5;
            const tooSlow = this.slowFor >= 1.5;
            const tooLong = this.pod === "escort" ? this.podTime > 16 : this.podTime > 8;
            if (nearIsland || tooSlow || tooLong) {
                this.pod = "leaving";
                this.podTime = 0;
            } else if (this.pod === "arriving") {
                let close = true;
                for (const d of this.dolphins) {
                    close &&= Math.hypot(d.x - (boat.x + fx * 0.8 + rx * d.side * 1.7), d.z - (boat.z + fz * 0.8 + rz * d.side * 1.7)) < 1.5;
                }
                if (close) {
                    this.pod = "escort";
                    this.podTime = 0;
                }
            }
        } else if (this.pod === "leaving" && this.podTime > 2.6) {
            this.pod = "away";
            this.podAllowedAt = this.playTime + 25;
            for (const d of this.dolphins) d.group.visible = false;
            return;
        }

        for (const d of this.dolphins) {
            let goalVx: number;
            let goalVz: number;
            let goalY = DOLPHIN_DEPTH + this.ctx.seaHeight(d.x, d.z) * 0.85;
            if (this.pod === "leaving") {
                // Dive and peel away to the side.
                goalVx = bvx * 0.5 + rx * d.side * 3;
                goalVz = bvz * 0.5 + rz * d.side * 3;
                goalY = -2.4;
            } else {
                // Hold a spot beside the bow, matching the boat.
                const tx = boat.x + fx * 0.8 + rx * d.side * 1.7;
                const tz = boat.z + fz * 0.8 + rz * d.side * 1.7;
                let cx = (tx - d.x) * 1.6;
                let cz = (tz - d.z) * 1.6;
                const cl = Math.hypot(cx, cz);
                if (cl > 5) {
                    cx *= 5 / cl;
                    cz *= 5 / cl;
                }
                goalVx = bvx + cx;
                goalVz = bvz + cz;
            }
            const k = damp(3, dt);
            d.vx += (goalVx - d.vx) * k;
            d.vz += (goalVz - d.vz) * k;
            d.x += d.vx * dt;
            d.z += d.vz * dt;
            const hs = Math.hypot(d.vx, d.vz);
            if (hs > 0.3) d.yaw += wrap(Math.atan2(-d.vx, -d.vz) - d.yaw) * damp(4, dt);

            // Porpoising: a leap every couple of seconds while riding along.
            const sea = this.ctx.seaHeight(d.x, d.z);
            let pitch = Math.sin(t * 3 + d.phase) * 0.08;
            if (d.leaping) {
                d.leapT += dt / LEAP_TIME;
                if (d.leapT >= 1) {
                    d.leaping = false;
                    d.y = DOLPHIN_DEPTH;
                } else {
                    const lift = d.leapHeight - DOLPHIN_DEPTH;
                    d.y = DOLPHIN_DEPTH + Math.sin(d.leapT * Math.PI) * lift;
                    const rise = (Math.cos(d.leapT * Math.PI) * Math.PI * lift) / LEAP_TIME;
                    pitch = Math.atan2(rise, Math.max(hs, 2));
                }
            } else {
                d.y += (goalY - d.y) * damp(this.pod === "leaving" ? 1.5 : 3, dt);
                if (this.pod === "leaving") pitch = -0.35;
                d.leapIn -= dt;
                const riding = this.pod === "escort" || (this.pod === "arriving" && this.podTime > 1.5);
                if (riding && d.leapIn <= 0 && this.ctx.floorAt(d.x, d.z) < -1.5) {
                    d.leaping = true;
                    d.leapT = 0;
                    d.leapHeight = 1.1 + Math.random() * 0.4;
                    d.leapIn = 1.6 + Math.random() * 0.6 + LEAP_TIME;
                }
            }
            d.pitch += (pitch - d.pitch) * damp(d.leaping ? 14 : 4, dt);

            // White water where it breaks the surface, going up and coming down.
            // The margin keeps the fin-riding swim from splashing in every trough.
            const above = d.above ? d.y > sea - 0.2 : d.y > sea + 0.2;
            if (above !== d.above) {
                d.above = above;
                this.ctx.splash(d.x, d.z, 0.6);
            }

            d.group.position.set(d.x, d.y, d.z);
            d.group.rotation.set(d.pitch, d.yaw, 0);
            d.flukes.rotation.x = Math.sin(t * (d.leaping ? 5 : 9) + d.phase) * (d.leaping ? 0.2 : 0.35);
        }
    }
}
