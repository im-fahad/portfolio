// The small things that make the sea feel alive: drifting cloud shadows and
// wind on every material, foam trailing behind the boat, spray off the bow,
// and fireflies over the islands at night.
import {
    AdditiveBlending,
    BufferAttribute,
    BufferGeometry,
    Color,
    DoubleSide,
    DynamicDrawUsage,
    Mesh,
    Points,
    ShaderMaterial,
    type MeshLambertMaterial,
    type Scene,
} from "three";

import { shoreGLSL, shoreUniforms } from "./shore";

// ─── Shared GLSL ──────────────────────────────────────────────────────────────
export const noiseGLSL = /* glsl */ `
float seaHash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}
float seaNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(seaHash(i), seaHash(i + vec2(1.0, 0.0)), u.x), mix(seaHash(i + vec2(0.0, 1.0)), seaHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// 1 under a cloud, 0 in sunshine. Big soft shapes drifting with the wind.
float cloudShadow(vec2 p, float t) {
    vec2 q = p * 0.03 + vec2(t * 0.011, t * 0.006);
    float n = seaNoise(q) * 0.62 + seaNoise(q * 2.3 + 7.1) * 0.38;
    return smoothstep(0.5, 0.68, n);
}
`;

// Uniforms every shaded material shares: one update a frame moves them all.
export const sky = {
    uTime: { value: 0 },
    // How dark a cloud's shadow is (lighter at night).
    uCloud: { value: 0.22 },
};

// ─── Cloud shadows and wind for Lambert materials ─────────────────────────────
export interface ShadeOptions {
    // How far the tip of a 1-unit-tall blade moves in the wind (0 = still).
    sway?: number;
    speed?: number;
}

const swayChunk = (amount: number, speed: number) => /* glsl */ `
    {
        vec3 swayAt = vec3(0.0);
        #ifdef USE_INSTANCING
        swayAt = instanceMatrix[3].xyz;
        #endif
        float swayK = max(position.y, 0.0) * ${amount.toFixed(3)};
        transformed.x += sin(uTime * ${speed.toFixed(2)} + swayAt.x * 0.9 + swayAt.z * 0.6) * swayK;
        transformed.z += cos(uTime * ${(speed * 0.8).toFixed(2)} + swayAt.x * 0.5 - swayAt.z * 0.8) * swayK * 0.6;
    }
`;

// Adds drifting cloud shadows (and, for grass and seaweed, a sway in the wind)
// to a Lambert material.
export function shade<T extends MeshLambertMaterial>(material: T, options: ShadeOptions = {}) {
    const { sway = 0, speed = 2 } = options;
    material.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = sky.uTime;
        shader.uniforms.uCloud = sky.uCloud;
        shader.vertexShader = shader.vertexShader
            .replace("#include <common>", "#include <common>\nuniform float uTime;\nvarying vec2 vSkyXZ;")
            .replace("#include <project_vertex>", `${sway ? swayChunk(sway, speed) : ""}\n#include <project_vertex>`)
            .replace(
                "#include <worldpos_vertex>",
                `#include <worldpos_vertex>
    {
        vec4 skyPos = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
        skyPos = instanceMatrix * skyPos;
        #endif
        vSkyXZ = (modelMatrix * skyPos).xz;
    }`,
            );
        shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", `#include <common>\nuniform float uTime;\nuniform float uCloud;\nvarying vec2 vSkyXZ;\n${noiseGLSL}`)
            .replace("#include <opaque_fragment>", "outgoingLight *= 1.0 - uCloud * cloudShadow(vSkyXZ, uTime);\n#include <opaque_fragment>");
    };
    material.customProgramCacheKey = () => `sea-shade-${sway}-${speed}`;
    return material;
}

// ─── Spray ────────────────────────────────────────────────────────────────────
// Droplets thrown off the bow and out of splashes. Simulated on the CPU (a few
// hundred points), drawn as soft dots.
const SPRAY = 380;

const sprayVertex = /* glsl */ `
uniform float uPixelRatio;
attribute float aSize;
attribute float aAlpha;
varying float vAlpha;
void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixelRatio * (60.0 / -mv.z);
    vAlpha = aAlpha;
}
`;

const dotFragment = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;
void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.2, d) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
}
`;

export class Spray {
    readonly points: Points<BufferGeometry, ShaderMaterial>;
    private readonly vel = new Float32Array(SPRAY * 3);
    private readonly age = new Float32Array(SPRAY).fill(1);
    private readonly life = new Float32Array(SPRAY).fill(1);
    private readonly baseSize = new Float32Array(SPRAY);
    private next = 0;

    constructor(
        scene: Scene,
        pixelRatio: number,
        // Height of the water at (x, z): droplets vanish when they fall back in.
        private readonly sea: (x: number, z: number) => number,
    ) {
        const geo = new BufferGeometry();
        geo.setAttribute("position", new BufferAttribute(new Float32Array(SPRAY * 3), 3).setUsage(DynamicDrawUsage));
        geo.setAttribute("aSize", new BufferAttribute(new Float32Array(SPRAY), 1).setUsage(DynamicDrawUsage));
        geo.setAttribute("aAlpha", new BufferAttribute(new Float32Array(SPRAY), 1).setUsage(DynamicDrawUsage));
        const material = new ShaderMaterial({
            vertexShader: sprayVertex,
            fragmentShader: dotFragment,
            transparent: true,
            depthWrite: false,
            uniforms: { uPixelRatio: { value: pixelRatio }, uColor: { value: new Color("#ffffff") } },
        });
        this.points = new Points(geo, material);
        this.points.frustumCulled = false;
        this.points.renderOrder = 3;
        scene.add(this.points);
    }

    get color() {
        return this.points.material.uniforms.uColor.value as Color;
    }

    emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number) {
        const i = this.next;
        this.next = (this.next + 1) % SPRAY;
        const pos = this.points.geometry.attributes.position as BufferAttribute;
        pos.setXYZ(i, x, y, z);
        this.vel[i * 3] = vx;
        this.vel[i * 3 + 1] = vy;
        this.vel[i * 3 + 2] = vz;
        this.age[i] = 0;
        this.life[i] = life;
        this.baseSize[i] = size;
    }

    // A ring of droplets thrown up and out, for splashes. strength 0..1.
    burst(x: number, y: number, z: number, strength: number) {
        const count = Math.round(8 + strength * 22);
        for (let k = 0; k < count; k++) {
            const a = Math.random() * Math.PI * 2;
            const out = (0.8 + Math.random() * 1.8) * (0.6 + strength);
            this.emit(
                x + Math.cos(a) * 0.25,
                y,
                z + Math.sin(a) * 0.25,
                Math.cos(a) * out,
                (2.2 + Math.random() * 2.8) * (0.55 + strength * 0.7),
                Math.sin(a) * out,
                2 + Math.random() * 2.5 * (0.5 + strength),
                0.5 + Math.random() * 0.45,
            );
        }
    }

    update(dt: number) {
        const geo = this.points.geometry;
        const pos = geo.attributes.position as BufferAttribute;
        const size = geo.attributes.aSize as BufferAttribute;
        const alpha = geo.attributes.aAlpha as BufferAttribute;
        const v = this.vel;
        for (let i = 0; i < SPRAY; i++) {
            if (this.age[i] >= this.life[i]) {
                if (alpha.getX(i) !== 0) alpha.setX(i, 0);
                continue;
            }
            this.age[i] += dt;
            v[i * 3 + 1] -= 11 * dt;
            const x = pos.getX(i) + v[i * 3] * dt;
            const y = pos.getY(i) + v[i * 3 + 1] * dt;
            const z = pos.getZ(i) + v[i * 3 + 2] * dt;
            pos.setXYZ(i, x, y, z);
            const k = this.age[i] / this.life[i];
            // Gone when it drops back into the sea.
            if (v[i * 3 + 1] < 0 && y < this.sea(x, z)) this.age[i] = this.life[i];
            size.setX(i, this.baseSize[i] * (0.7 + k * 0.6));
            alpha.setX(i, this.age[i] >= this.life[i] ? 0 : (1 - k * k) * 0.9);
        }
        pos.needsUpdate = true;
        size.needsUpdate = true;
        alpha.needsUpdate = true;
    }
}

// ─── Foam trail ───────────────────────────────────────────────────────────────
// The wake as real foam on the water: two arms that spread out in a V behind
// the boat, and churned water from the propeller down the middle. Built from
// the boat's recent path and redrawn every frame.
const TRAIL = 80;
const TRAIL_LIFE = 3.6;

const trailVertex = /* glsl */ `
uniform float uTime;
uniform float uAmp;
attribute vec3 aInfo;
varying vec3 vInfo;
varying vec2 vXZ;
${shoreGLSL}
void main() {
    vec3 p = position;
    p.y = seaSurface(p.xz, uTime, uAmp) + 0.05;
    vInfo = aInfo;
    vXZ = p.xz;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const trailFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
varying vec3 vInfo; // x: across the strip (-1..1), y: strength, z: 1 for the middle
varying vec2 vXZ;
${noiseGLSL}
void main() {
    float edge = 1.0 - vInfo.x * vInfo.x;
    float n = seaNoise(vXZ * 2.4 + vec2(uTime * 0.15, 0.0)) * 0.6 + seaNoise(vXZ * 6.5 - uTime * 0.25) * 0.4;
    // Fresh foam is solid; as it ages it breaks up into patches.
    float foam = smoothstep(0.62 - vInfo.y * 0.5, 0.92, n + edge * 0.3);
    float a = vInfo.y * edge * foam * mix(1.0, 0.85, vInfo.z);
    if (a < 0.01) discard;
    gl_FragColor = vec4(uColor, min(a * 1.35, 0.95));
    #include <colorspace_fragment>
}
`;

interface TrailSample {
    x: number;
    z: number;
    // The boat's right-hand side when the sample was taken.
    rx: number;
    rz: number;
    t: number;
    // 0..1, from the boat's speed: faster boats leave whiter, wider wakes.
    s: number;
}

export class FoamTrail {
    readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
    private readonly samples: TrailSample[] = [];
    private readonly head: TrailSample = { x: 0, z: 0, rx: 1, rz: 0, t: 0, s: 0 };
    private timer = 0;

    constructor(scene: Scene, amp: number) {
        const geo = new BufferGeometry();
        // Three strips (left arm, right arm, middle), two vertices across each.
        const verts = (TRAIL + 1) * 6;
        geo.setAttribute("position", new BufferAttribute(new Float32Array(verts * 3), 3).setUsage(DynamicDrawUsage));
        geo.setAttribute("aInfo", new BufferAttribute(new Float32Array(verts * 3), 3).setUsage(DynamicDrawUsage));
        const index: number[] = [];
        for (let j = 0; j < TRAIL; j++) {
            for (let k = 0; k < 3; k++) {
                const a = (j * 3 + k) * 2;
                const c = ((j + 1) * 3 + k) * 2;
                index.push(a, c, a + 1, a + 1, c, c + 1);
            }
        }
        geo.setIndex(index);
        geo.setDrawRange(0, 0);
        const material = new ShaderMaterial({
            vertexShader: trailVertex,
            fragmentShader: trailFragment,
            transparent: true,
            depthWrite: false,
            side: DoubleSide,
            uniforms: {
                uTime: { value: 0 },
                uAmp: { value: amp },
                uColor: { value: new Color("#ffffff") },
                ...shoreUniforms(),
            },
        });
        this.mesh = new Mesh(geo, material);
        this.mesh.frustumCulled = false;
        this.mesh.renderOrder = 2;
        scene.add(this.mesh);
    }

    get color() {
        return this.mesh.material.uniforms.uColor.value as Color;
    }

    // Called every frame with the stern's position, the boat's right-hand
    // direction and its speed as 0..1.
    update(t: number, dt: number, x: number, z: number, rx: number, rz: number, strength: number) {
        this.mesh.material.uniforms.uTime.value = t;
        Object.assign(this.head, { x, z, rx, rz, t, s: strength });
        this.timer -= dt;
        if (strength > 0.06 && this.timer <= 0) {
            this.timer = 0.05;
            const reuse = this.samples.length >= TRAIL ? this.samples.shift()! : ({} as TrailSample);
            this.samples.push(Object.assign(reuse, this.head));
        }
        while (this.samples.length && t - this.samples[0].t > TRAIL_LIFE) this.samples.shift();

        const geo = this.mesh.geometry;
        const pos = geo.attributes.position as BufferAttribute;
        const info = geo.attributes.aInfo as BufferAttribute;
        const list = this.samples;
        const count = list.length + (strength > 0.06 ? 1 : 0);
        for (let j = 0; j < count; j++) {
            const p = j < list.length ? list[j] : this.head;
            const age = t - p.t;
            const life = 1 - age / TRAIL_LIFE;
            const arm = p.s * Math.pow(Math.max(0, life), 1.4);
            const mid = p.s * Math.pow(Math.max(0, 1 - age / (TRAIL_LIFE * 0.55)), 1.2);
            // The arms move outward as they age: the V of a boat's wake.
            const off = 0.42 + age * (0.45 + 0.95 * p.s);
            const w = 0.16 + age * 0.32;
            const half = 0.3 + age * 0.45;
            const base = j * 6;
            for (let side = 0; side < 2; side++) {
                const sg = side ? 1 : -1;
                pos.setXYZ(base + side * 2, p.x + p.rx * sg * (off - w), 0, p.z + p.rz * sg * (off - w));
                pos.setXYZ(base + side * 2 + 1, p.x + p.rx * sg * (off + w), 0, p.z + p.rz * sg * (off + w));
                info.setXYZ(base + side * 2, -1, arm, 0);
                info.setXYZ(base + side * 2 + 1, 1, arm, 0);
            }
            pos.setXYZ(base + 4, p.x - p.rx * half, 0, p.z - p.rz * half);
            pos.setXYZ(base + 5, p.x + p.rx * half, 0, p.z + p.rz * half);
            info.setXYZ(base + 4, -1, mid, 1);
            info.setXYZ(base + 5, 1, mid, 1);
        }
        pos.needsUpdate = true;
        info.needsUpdate = true;
        geo.setDrawRange(0, Math.max(0, count - 1) * 18);
    }
}

// ─── Marks on the water ───────────────────────────────────────────────────────
// For flat things that lie on the sea (splash rings, the tap marker): every
// vertex is lifted onto the waves, so a ring bends over a crest instead of
// being cut in half by it.
const surfaceVertex = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform float uLift;
${shoreGLSL}
void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    world.y = seaSurface(world.xz, uTime, uAmp) + uLift;
    gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const surfaceFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
void main() {
    gl_FragColor = vec4(uColor, uOpacity);
    #include <colorspace_fragment>
}
`;

export type SurfaceMaterial = ShaderMaterial & { uniforms: { uColor: { value: Color }; uOpacity: { value: number } } };

export function surfaceMaterial(amp: number, lift = 0.07) {
    return new ShaderMaterial({
        vertexShader: surfaceVertex,
        fragmentShader: surfaceFragment,
        transparent: true,
        depthWrite: false,
        uniforms: {
            uTime: sky.uTime,
            uAmp: { value: amp },
            uLift: { value: lift },
            uColor: { value: new Color("#ffffff") },
            uOpacity: { value: 0 },
            ...shoreUniforms(),
        },
    }) as SurfaceMaterial;
}

// ─── Fireflies ────────────────────────────────────────────────────────────────
const fireflyVertex = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
uniform float uNight;
attribute float aSeed;
varying float vAlpha;
void main() {
    vec3 p = position + vec3(
        sin(uTime * 0.6 + aSeed * 12.0) * 0.4,
        sin(uTime * 0.9 + aSeed * 7.0) * 0.3,
        cos(uTime * 0.5 + aSeed * 9.0) * 0.4
    );
    float blink = pow(0.5 + 0.5 * sin(uTime * (1.4 + aSeed) + aSeed * 40.0), 4.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (2.5 + 3.5 * blink) * uPixelRatio * (60.0 / -mv.z);
    vAlpha = blink * uNight;
}
`;

// Little lights drifting over the grass, only after dark.
export class Fireflies {
    readonly points: Points<BufferGeometry, ShaderMaterial>;

    constructor(scene: Scene, spots: number[], pixelRatio: number) {
        const geo = new BufferGeometry();
        geo.setAttribute("position", new BufferAttribute(new Float32Array(spots), 3));
        const seeds = new Float32Array(spots.length / 3);
        for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
        geo.setAttribute("aSeed", new BufferAttribute(seeds, 1));
        const material = new ShaderMaterial({
            vertexShader: fireflyVertex,
            fragmentShader: dotFragment,
            transparent: true,
            depthWrite: false,
            blending: AdditiveBlending,
            uniforms: {
                uTime: { value: 0 },
                uPixelRatio: { value: pixelRatio },
                uNight: { value: 0 },
                uColor: { value: new Color("#e9ff8a") },
            },
        });
        this.points = new Points(geo, material);
        this.points.frustumCulled = false;
        this.points.renderOrder = 3;
        this.points.visible = false;
        scene.add(this.points);
    }

    update(t: number, night: number) {
        const u = this.points.material.uniforms;
        u.uTime.value = t;
        u.uNight.value = Math.max(0, (night - 0.3) / 0.7);
        this.points.visible = night > 0.32;
    }
}
