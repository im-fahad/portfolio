// The 3D world of /play: a small sea of islands and a tugboat to sail between
// them. Plain three.js, no physics engine: the boat, the buoys and the
// collisions are simple 2D circles on the water, which is all a sea needs.
//
// The page around it (Play.tsx) owns the HTML: cards, labels, minimap. The
// world reports where the boat is and which island it is near through hooks.
import {
    BoxGeometry,
    BufferAttribute,
    CircleGeometry,
    Color,
    CylinderGeometry,
    DirectionalLight,
    Fog,
    Group,
    HemisphereLight,
    IcosahedronGeometry,
    InstancedMesh,
    Mesh,
    MeshBasicMaterial,
    MeshLambertMaterial,
    Object3D,
    PCFShadowMap,
    PerspectiveCamera,
    Plane,
    PlaneGeometry,
    Raycaster,
    RingGeometry,
    SRGBColorSpace,
    Scene,
    ShaderMaterial,
    Texture,
    TextureLoader,
    Vector2,
    Vector3,
    WebGLRenderer,
} from "three";

import { islands, type Island, type IslandId } from "./islands";
import {
    Kit,
    accessifyProps,
    bird,
    buoy,
    decorate,
    dock,
    harborProps,
    homeProps,
    ideezaProps,
    lighthouseProps,
    owndeskProps,
    ownspaceProps,
    postProps,
    random,
    tugboat,
    type Textures,
} from "./props";
import { Fireflies, FoamTrail, Spray, noiseGLSL, sky, surfaceMaterial, type SurfaceMaterial } from "./effects";
import { SeaLife } from "./life";
import { floorAt, shoalDamp, shoreGLSL, shoreRadius, shoreUniforms } from "./shore";
import { Sound } from "./sound";
import { buildFlora, buildTerrain, fireflySpots } from "./terrain";
import { waveHeight } from "./waves";

export interface WorldHooks {
    onReady(): void;
    // The island the boat is close to, or null out at sea.
    onNear(id: IslandId | null): void;
    // The first time the boat reaches an island.
    onVisit(id: IslandId): void;
    // The visitor moved the boat for the first time.
    onMove(): void;
    // Every frame, for the minimap.
    onFrame(x: number, z: number, heading: number): void;
}

export interface WorldOptions {
    container: HTMLElement;
    hooks: WorldHooks;
    avatar: string;
    shots: { name: string; src: string; width: number; height: number }[];
    reducedMotion: boolean;
    coarse: boolean;
}

// ─── Look ─────────────────────────────────────────────────────────────────────
const DAY = {
    sky: new Color("#bfe4ee"),
    deep: new Color("#1d8bad"),
    shallow: new Color("#45c4cc"),
    foam: new Color("#ffffff"),
    hemiSky: new Color("#ffffff"),
    hemiGround: new Color("#8fae96"),
    hemi: 1.25,
    sun: new Color("#fff3df"),
    sunI: 2.3,
    glow: 0.15,
    beam: 0.05,
    wake: new Color("#ffffff"),
};
const NIGHT = {
    sky: new Color("#0d1a33"),
    deep: new Color("#08243c"),
    shallow: new Color("#165071"),
    foam: new Color("#4f86b0"),
    hemiSky: new Color("#7387c4"),
    hemiGround: new Color("#1b2433"),
    hemi: 0.9,
    sun: new Color("#9fb4ff"),
    sunI: 0.85,
    glow: 2.4,
    beam: 0.32,
    wake: new Color("#7ff8ff"),
};

const FOG_NEAR = 40;
const FOG_FAR = 100;
// Camera offset from the point it follows: behind (toward +z) and above.
const CAMERA_OFFSET = new Vector3(0, 21, 25);
// The sea gently turns the boat back beyond this distance from home.
const SEA_EDGE = 80;

// ─── Boat handling ────────────────────────────────────────────────────────────
const MAX_SPEED = 9;
const BOOST = 1.6;
const TURN_RATE = 2.8;
const BOAT_RADIUS = 0.85;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

// ─── Water ────────────────────────────────────────────────────────────────────
// Low-poly water: each triangle is shaded flat from its own slope (the
// derivatives of the world position). It is clear over the sandy shelf around
// each island, so the seabed, the fish and the boat's keel show through, and
// turns deep blue further out. Light dances on the sand in the shallows, foam
// laps at the beach and lines of surf roll in toward it.
const waterVertex = /* glsl */ `
uniform float uTime;
uniform float uAmp;
varying vec3 vWorld;
${shoreGLSL}
void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    world.y += seaSurface(world.xz, uTime, uAmp);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const waterFragment = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform float uCloud;
uniform float uCaustic;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uFoam;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vWorld;
${shoreGLSL}
${noiseGLSL}

// Lays src over dst (straight alpha).
vec4 over(vec4 dst, vec4 src) {
    float a = src.a + dst.a * (1.0 - src.a);
    vec3 c = (src.rgb * src.a + dst.rgb * dst.a * (1.0 - src.a)) / max(a, 0.0001);
    return vec4(c, a);
}

void main() {
    vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    if (n.y < 0.0) n = -n;
    vec2 sf = seaFloor(vWorld.xz);
    float depth = max(vWorld.y - sf.x, 0.0);
    float shore = sf.y;
    vec3 view = normalize(cameraPosition - vWorld);

    // The water itself: clear turquoise over the sand, deep blue further out,
    // lighter on the crests.
    float deepK = smoothstep(0.15, 3.4, depth);
    vec3 color = mix(uShallow, uDeep, deepK);
    float crest = smoothstep(-0.35, 0.4, vWorld.y / max(uAmp, 0.01));
    color = mix(color, uShallow, crest * 0.4 * deepK);
    float diffuse = max(dot(n, uSunDir), 0.0);
    color *= 0.62 + 0.45 * diffuse;
    float fresnel = pow(1.0 - max(dot(n, view), 0.0), 3.0);
    float alpha = mix(0.14, 1.0, smoothstep(0.0, 2.8, depth));
    alpha = min(1.0, alpha + fresnel * 0.45);
    vec4 water = vec4(color, alpha);

    // Caustics: thin bright lines where two drifting noise fields cross,
    // strongest in the shallows.
    vec2 cp = vWorld.xz * 1.15;
    float c1 = seaNoise(cp + vec2(uTime * 0.32, uTime * 0.21));
    float c2 = seaNoise(cp * 1.6 + vec2(-uTime * 0.27, uTime * 0.3) + 4.3);
    float caustic = pow(1.0 - abs(c1 - c2), 9.0);
    float shallow = (1.0 - smoothstep(0.08, 2.2, depth)) * smoothstep(0.0, 0.12, depth);
    water = over(water, vec4(min(uSunColor * 1.2, vec3(1.0)), caustic * shallow * uCaustic));

    // Sunlight glinting off the slopes facing the sun.
    float spec = pow(max(dot(n, normalize(uSunDir + view)), 0.0), 80.0);
    water = over(water, vec4(uSunColor, min(spec * 0.45, 0.8)));

    // Foam: the swash where the water runs up the sand, and broken lines of
    // surf rolling in toward the beach.
    float grain = seaNoise(vWorld.xz * 2.2 + vec2(uTime * 0.25, -uTime * 0.18));
    float swash = (1.0 - smoothstep(0.02, 0.16, depth)) * (0.65 + 0.35 * grain);
    float wobble = seaNoise(vWorld.xz * 0.7 + uTime * 0.08) * 0.7;
    float surf = smoothstep(0.62, 0.92, sin((shore + wobble) * 2.8 + uTime * 1.5));
    surf *= (1.0 - smoothstep(0.4, 2.6, shore)) * smoothstep(-0.1, 0.25, shore);
    surf *= smoothstep(0.3, 0.6, seaNoise(vWorld.xz * 1.4 - vec2(uTime * 0.12, 0.0)));
    float foam = max(swash, surf * 0.8);
    water = over(water, vec4(uFoam, foam * 0.9));

    // Shadows of passing clouds, then the haze in the distance.
    water.rgb *= 1.0 - uCloud * cloudShadow(vWorld.xz, uTime);
    float fog = smoothstep(uFogNear, uFogFar, length(vWorld - cameraPosition));
    water.rgb = mix(water.rgb, uFogColor, fog);
    water.a = mix(water.a, 1.0, fog);
    gl_FragColor = water;
    #include <colorspace_fragment>
}
`;

// ─── Runtime state ────────────────────────────────────────────────────────────
interface PlacedIsland {
    def: Island;
    index: number;
    dockAngle: number;
    // Where auto-sail stops: beside the dock.
    berth: { x: number; z: number };
    // The dock as a segment, for collisions.
    dock: { ax: number; az: number; bx: number; bz: number };
    hit: Mesh;
    label: Vector3;
}

interface Buoy {
    group: Group;
    x: number;
    z: number;
    vx: number;
    vz: number;
    spin: number;
    phase: number;
}

interface Bird {
    group: Group;
    wings: Group[];
    cx: number;
    cz: number;
    radius: number;
    speed: number;
    height: number;
    phase: number;
}

interface Puff {
    mesh: Mesh<IcosahedronGeometry, MeshLambertMaterial>;
    age: number;
    life: number;
    vx: number;
    vy: number;
    vz: number;
}

interface Ring {
    mesh: Mesh;
    material: SurfaceMaterial;
    age: number;
    x: number;
    z: number;
    size: number;
}

// A gull resting on a buoy. It takes off when the boat comes close, circles
// overhead and lands again once the boat has gone.
interface Gull {
    group: Group;
    wings: Group[];
    buoy: Buoy;
    state: "perched" | "flying" | "landing";
    t: number;
    phase: number;
    // Where the landing starts from.
    from: Vector3;
}

const CONFETTI_COUNT = 140;

export class World {
    private readonly renderer: WebGLRenderer;
    private readonly scene = new Scene();
    private readonly camera = new PerspectiveCamera(40, 1, 0.5, 260);
    private readonly kit = new Kit();
    readonly sound = new Sound();
    private readonly hooks: WorldHooks;
    private readonly container: HTMLElement;
    private readonly amp: number;
    private readonly reducedMotion: boolean;
    private readonly coarse: boolean;

    private readonly sun = new DirectionalLight("#ffffff", 2);
    private readonly hemi = new HemisphereLight("#ffffff", "#888888", 1);
    private readonly fog = new Fog("#ffffff", FOG_NEAR, FOG_FAR);
    private readonly water: Mesh<PlaneGeometry, ShaderMaterial>;
    private readonly waterCell: number;
    private beamMaterial?: MeshBasicMaterial;
    private raiseMailFlag?: () => void;

    private readonly placed: PlacedIsland[] = [];
    private readonly labels = new Map<IslandId, HTMLElement>();
    private readonly boat = {
        group: new Group(),
        chimney: new Object3D(),
        x: 2.6,
        z: 9.2,
        heading: -Math.PI / 2,
        // Speed along the heading, and sideways (to starboard): the boat slides
        // a little through its turns before the keel bites.
        speed: 0,
        slip: 0,
        throttle: 0,
        accel: 0,
        // How fast it is really moving over the water (zero when pinned
        // against a dock, whatever the engine is doing).
        ground: 0,
        lastX: 2.6,
        lastZ: 9.2,
        driftX: 0,
        driftZ: 0,
        turn: 0,
        roll: 0,
        pitch: 0,
        squash: 0,
        hop: 0,
        hopV: 0,
    };

    private readonly keys = new Set<string>();
    private boost = false;
    private readonly pointer = { down: false, holding: false, id: -1, at: 0, x: 0, y: 0, ndc: new Vector2() };
    private auto: { x: number; z: number; island?: IslandId } | null = null;
    private active = false;
    private moved = false;

    private near: IslandId | null = null;
    private readonly visited = new Set<IslandId>();

    private readonly buoys: Buoy[] = [];
    private readonly birds: Bird[] = [];
    private readonly puffs: Puff[] = [];
    private puffTimer = 0;
    private readonly rings: Ring[] = [];
    private readonly gulls: Gull[] = [];
    private readonly parts: ReturnType<typeof tugboat>;
    private readonly flagRest: Float32Array;
    private readonly trail: FoamTrail;
    private readonly spray: Spray;
    private sprayDue = 0;
    private splashAt = -1;
    private bellAt = -1;
    private gullAt = -1;
    private readonly life: SeaLife;
    private readonly fireflies: Fireflies;
    private readonly marker: { mesh: Mesh; material: SurfaceMaterial; age: number; x: number; z: number; show: number };
    private readonly confetti: {
        mesh: InstancedMesh;
        pos: Float32Array;
        vel: Float32Array;
        rot: Float32Array;
        age: number;
    };

    private readonly camTarget = new Vector3();
    private zoom = 1.6;
    private zoomTarget = 1.6;
    // Pixels to shift the view by, so an open card never hides the island.
    private readonly shift = { x: 0, y: 0, tx: 0, ty: 0 };
    private shake = 0;
    private night: number;
    private nightTarget: number;

    private readonly raycaster = new Raycaster();
    private readonly seaPlane = new Plane(new Vector3(0, 1, 0), 0);
    private readonly tmp = new Vector3();
    private readonly dummy = new Object3D();

    private time = 0;
    private last = performance.now() / 1000;
    private raf = 0;
    private ready = false;
    private readonly cleanup: (() => void)[] = [];

    constructor(options: WorldOptions) {
        const { container, hooks, coarse } = options;
        this.container = container;
        this.hooks = hooks;
        this.reducedMotion = options.reducedMotion;
        this.coarse = coarse;
        this.amp = options.reducedMotion ? 0.45 : 1;

        this.renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.5 : 2));
        this.renderer.outputColorSpace = SRGBColorSpace;
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = PCFShadowMap;
        const canvas = this.renderer.domElement;
        canvas.style.display = "block";
        canvas.style.touchAction = "none";
        canvas.setAttribute("aria-hidden", "true");
        container.appendChild(canvas);

        this.night = this.nightTarget = document.documentElement.classList.contains("dark") ? 1 : 0;

        // Lights and fog.
        this.scene.fog = this.fog;
        this.scene.add(this.hemi);
        this.sun.castShadow = true;
        this.sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
        Object.assign(this.sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 120 });
        this.sun.shadow.bias = -0.0006;
        this.sun.shadow.normalBias = 0.03;
        this.scene.add(this.sun, this.sun.target);

        // Water: a grid that follows the boat; the waves are computed from
        // world positions, so it never seems to move.
        const size = 220;
        const segments = coarse ? 110 : 150;
        this.waterCell = size / segments;
        const waterGeo = new PlaneGeometry(size, size, segments, segments);
        waterGeo.rotateX(-Math.PI / 2);
        const waterMat = new ShaderMaterial({
            vertexShader: waterVertex,
            fragmentShader: waterFragment,
            // See-through over the shallows; drawn after everything solid.
            transparent: true,
            uniforms: {
                uTime: { value: 0 },
                uAmp: { value: this.amp },
                uCloud: sky.uCloud,
                uCaustic: { value: 0.55 },
                uDeep: { value: new Color() },
                uShallow: { value: new Color() },
                uFoam: { value: new Color() },
                uSunDir: { value: new Vector3(-0.45, 0.75, 0.48).normalize() },
                uSunColor: { value: new Color() },
                uFogColor: { value: new Color() },
                uFogNear: { value: FOG_NEAR },
                uFogFar: { value: FOG_FAR },
                ...shoreUniforms(),
            },
        });
        this.water = new Mesh(waterGeo, waterMat);
        this.water.renderOrder = 1;
        this.scene.add(this.water);

        // Islands.
        const textures = this.loadTextures(options);
        this.buildIslands(textures);

        // The boat.
        const tug = tugboat(this.kit);
        this.parts = tug;
        this.boat.group.add(tug.group);
        this.boat.chimney = tug.chimney;
        this.boat.group.rotation.order = "YXZ";
        this.scene.add(this.boat.group);
        this.flagRest = Float32Array.from(tug.flag.geometry.attributes.position.array);
        tug.pool.rotation.order = "YXZ";
        this.scene.add(tug.pool);

        const pixelRatio = this.renderer.getPixelRatio();
        this.trail = new FoamTrail(this.scene, this.amp);
        this.spray = new Spray(this.scene, pixelRatio, this.seaHeight);
        this.buildSeaLife();
        this.life = new SeaLife({
            scene: this.scene,
            kit: this.kit,
            reducedMotion: this.reducedMotion,
            seaHeight: this.seaHeight,
            floorAt: (x, z) => floorAt(x, z),
            shoreRadius: (isl, x, z) => shoreRadius(islands.indexOf(isl), x, z),
            splash: (x, z, strength) => this.splash(x, z, strength),
        });
        this.fireflies = new Fireflies(
            this.scene,
            this.placed.flatMap((p) => fireflySpots(p.index, p.dockAngle, 10)),
            pixelRatio,
        );
        this.marker = this.buildMarker();
        this.confetti = this.buildConfetti();

        this.applyPalette();
        this.camTarget.set(this.boat.x, 0, this.boat.z);
        this.listen();
        this.resize();
        this.loop();
    }

    // ─── Public ───────────────────────────────────────────────────────────────
    // Lets the visitor steer, and brings the camera down from the overview.
    start() {
        this.active = true;
        this.zoomTarget = 1.12;
    }

    // Moves the picture right (x) or up (y) by this many pixels, to make room
    // for a card on the left or a sheet at the bottom.
    setViewShift(x: number, y: number) {
        this.shift.tx = x;
        this.shift.ty = y;
    }

    sailTo(id: IslandId) {
        const p = this.placed.find((i) => i.def.id === id);
        if (!p) return;
        this.auto = { x: p.berth.x, z: p.berth.z, island: id };
    }

    horn() {
        this.sound.horn();
        this.boat.hopV = 3.2;
        for (let i = 0; i < 4; i++) this.spawnPuff(0.6 + i * 0.15);
    }

    celebrate() {
        this.sound.fanfare();
        if (this.reducedMotion) return;
        const { pos, vel, rot } = this.confetti;
        for (let i = 0; i < CONFETTI_COUNT; i++) {
            pos[i * 3] = this.boat.x + (Math.random() - 0.5) * 1.5;
            pos[i * 3 + 1] = 1.2;
            pos[i * 3 + 2] = this.boat.z + (Math.random() - 0.5) * 1.5;
            const a = Math.random() * Math.PI * 2;
            const s = 2 + Math.random() * 4;
            vel[i * 3] = Math.cos(a) * s;
            vel[i * 3 + 1] = 7 + Math.random() * 6;
            vel[i * 3 + 2] = Math.sin(a) * s;
            rot[i] = Math.random() * 6;
        }
        this.confetti.age = 0;
    }

    setLabel(id: IslandId, el: HTMLElement | null) {
        if (el) this.labels.set(id, el);
        else this.labels.delete(id);
    }

    dispose() {
        cancelAnimationFrame(this.raf);
        this.cleanup.forEach((fn) => fn());
        this.sound.dispose();
        this.scene.traverse((obj) => {
            const mesh = obj as Mesh;
            if (mesh.geometry) mesh.geometry.dispose();
            const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
            for (const m of mats) {
                const map = (m as MeshBasicMaterial).map;
                if (map) map.dispose();
                m.dispose();
            }
        });
        this.renderer.dispose();
        this.renderer.domElement.remove();
    }

    // ─── Building ─────────────────────────────────────────────────────────────
    private loadTextures(options: WorldOptions): Textures {
        const loader = new TextureLoader();
        const aniso = this.renderer.capabilities.getMaxAnisotropy();
        const load = (src: string) => {
            const t: Texture = loader.load(src, () => this.markReady());
            t.colorSpace = SRGBColorSpace;
            t.anisotropy = aniso;
            return t;
        };
        const shot: Textures["shot"] = {};
        for (const s of options.shots) shot[s.name] = { texture: load(s.src), aspect: s.width / s.height };
        return { avatar: load(options.avatar), shot };
    }

    private buildIslands(textures: Textures) {
        const kit = this.kit;
        islands.forEach((def, index) => {
            const rand = random(index * 977 + 13);
            // Docks face home; home's faces the camera, where the boat starts.
            const dockAngle = def.id === "home" ? 0 : Math.atan2(-def.x, -def.z);
            const group = new Group();
            group.position.set(def.x, 0, def.z);
            group.add(buildTerrain(index, dockAngle), dock(kit, def, dockAngle), buildFlora(kit, index, dockAngle));

            let props: Group;
            switch (def.id) {
                case "home":
                    props = homeProps(kit, textures);
                    break;
                case "ideeza":
                    props = ideezaProps(kit, textures);
                    break;
                case "owndesk":
                    props = owndeskProps(kit, textures);
                    break;
                case "ownspace":
                    props = ownspaceProps(kit, textures);
                    break;
                case "accessify":
                    props = accessifyProps(kit, textures);
                    break;
                case "harbor":
                    props = harborProps(kit);
                    break;
                case "lighthouse": {
                    const l = lighthouseProps(kit);
                    this.beamMaterial = l.beam;
                    props = l.group;
                    break;
                }
                case "post": {
                    const p = postProps(kit);
                    this.raiseMailFlag = p.raiseFlag;
                    props = p.group;
                    break;
                }
            }
            group.add(props);
            group.add(decorate(kit, def, index, dockAngle, def.id === "home" ? 4 : 5, rand));

            // An invisible cylinder for clicks and taps on the island.
            const hit = new Mesh(new CylinderGeometry(def.r, def.r, 9, 12), new MeshBasicMaterial({ visible: false }));
            hit.position.y = 3.5;
            hit.userData.island = def.id;
            group.add(hit);
            this.scene.add(group);

            const sin = Math.sin(dockAngle);
            const cos = Math.cos(dockAngle);
            const side = dockAngle + 0.5;
            const start = def.r * 0.7;
            const end = def.r + 3.05;
            this.placed.push({
                def,
                index,
                dockAngle,
                berth: { x: def.x + Math.sin(side) * (def.r + 2.6), z: def.z + Math.cos(side) * (def.r + 2.6) },
                dock: { ax: def.x + sin * start, az: def.z + cos * start, bx: def.x + sin * end, bz: def.z + cos * end },
                hit,
                label: new Vector3(def.x, def.labelY, def.z),
            });
        });
    }

    private buildSeaLife() {
        const rand = random(4242);
        // Buoys along the routes between islands.
        const colors = ["#e14b4b", "#f2b84b", "#2a9d8f"];
        for (let i = 0; i < 9; i++) {
            let x = 0;
            let z = 0;
            for (let tries = 0; tries < 30; tries++) {
                const a = rand() * Math.PI * 2;
                const d = 14 + rand() * 40;
                x = Math.sin(a) * d;
                z = Math.cos(a) * d;
                if (islands.every((isl) => Math.hypot(x - isl.x, z - isl.z) > isl.r + 6)) break;
            }
            const group = buoy(this.kit, colors[i % colors.length]);
            this.scene.add(group);
            const u: Buoy = { group, x, z, vx: 0, vz: 0, spin: 0, phase: rand() * 6 };
            this.buoys.push(u);
            // Every third buoy has a gull sitting on it.
            if (i % 3 === 0) {
                const g = bird(this.kit);
                this.scene.add(g.group);
                this.gulls.push({ ...g, buoy: u, state: "perched", t: 0, phase: rand() * 6, from: new Vector3() });
            }
        }

        // Gulls circling above the islands.
        for (let i = 0; i < 5; i++) {
            const home = islands[(i * 3 + 1) % islands.length];
            const b = bird(this.kit);
            this.scene.add(b.group);
            this.birds.push({
                ...b,
                cx: home.x,
                cz: home.z,
                radius: 6 + rand() * 5,
                speed: (0.35 + rand() * 0.25) * (rand() > 0.5 ? 1 : -1),
                height: 7 + rand() * 3,
                phase: rand() * 6,
            });
        }

        // Smoke puffs from the chimney: soft and see-through, thinning as they rise.
        const puffGeo = new IcosahedronGeometry(0.18, 1);
        for (let i = 0; i < 26; i++) {
            const mesh = new Mesh(puffGeo, new MeshLambertMaterial({ color: "#eef0f2", transparent: true, opacity: 0, depthWrite: false }));
            mesh.visible = false;
            mesh.renderOrder = 3;
            this.scene.add(mesh);
            this.puffs.push({ mesh, age: 0, life: 0, vx: 0, vy: 0, vz: 0 });
        }

        // Splash rings.
        const ringGeo = new RingGeometry(0.55, 0.75, 24);
        ringGeo.rotateX(-Math.PI / 2);
        for (let i = 0; i < 12; i++) {
            const material = surfaceMaterial(this.amp);
            const mesh = new Mesh(ringGeo, material);
            mesh.visible = false;
            mesh.renderOrder = 3;
            this.scene.add(mesh);
            this.rings.push({ mesh, material, age: 99, x: 0, z: 0, size: 1 });
        }
    }

    // A ring that pulses on the water where a tap sent the boat.
    private buildMarker() {
        const geo = new RingGeometry(0.62, 0.86, 32);
        geo.rotateX(-Math.PI / 2);
        const material = surfaceMaterial(this.amp, 0.1);
        const mesh = new Mesh(geo, material);
        const dot = new Mesh(new CircleGeometry(0.2, 16), material);
        dot.rotation.x = -Math.PI / 2;
        mesh.add(dot);
        mesh.visible = false;
        mesh.renderOrder = 3;
        dot.renderOrder = 3;
        this.scene.add(mesh);
        return { mesh, material, age: 0, x: NaN, z: NaN, show: 0 };
    }

    private buildConfetti() {
        const mesh = new InstancedMesh(new BoxGeometry(0.16, 0.16, 0.04), new MeshBasicMaterial(), CONFETTI_COUNT);
        const palette = ["#f2b84b", "#e76f51", "#2a9d8f", "#8b5cf6", "#3b82f6", "#f472b6"].map((c) => new Color(c));
        for (let i = 0; i < CONFETTI_COUNT; i++) mesh.setColorAt(i, palette[i % palette.length]);
        mesh.frustumCulled = false;
        mesh.visible = false;
        this.scene.add(mesh);
        return {
            mesh,
            pos: new Float32Array(CONFETTI_COUNT * 3),
            vel: new Float32Array(CONFETTI_COUNT * 3),
            rot: new Float32Array(CONFETTI_COUNT),
            age: 99,
        };
    }

    // ─── Input ────────────────────────────────────────────────────────────────
    private listen() {
        const canvas = this.renderer.domElement;
        const on = <K extends keyof WindowEventMap>(target: Window | HTMLElement, type: K, fn: (e: WindowEventMap[K]) => void, opts?: AddEventListenerOptions) => {
            target.addEventListener(type, fn as EventListener, opts);
            this.cleanup.push(() => target.removeEventListener(type, fn as EventListener, opts));
        };

        const gameKey = (e: KeyboardEvent) => {
            if (!this.active || e.metaKey || e.ctrlKey || e.altKey) return null;
            const t = e.target as HTMLElement | null;
            if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return null;
            return e.code;
        };
        on(window, "keydown", (e) => {
            const code = gameKey(e);
            if (!code) return;
            if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"].includes(code)) {
                e.preventDefault();
                this.keys.add(code);
                this.auto = null;
            } else if (code === "ShiftLeft" || code === "ShiftRight") {
                this.boost = true;
            } else if (code === "KeyH" && !e.repeat) {
                this.horn();
            }
        });
        on(window, "keyup", (e) => {
            this.keys.delete(e.code);
            if (e.code === "ShiftLeft" || e.code === "ShiftRight") this.boost = false;
        });
        on(window, "blur", () => {
            this.keys.clear();
            this.boost = false;
            this.pointer.down = false;
        });

        const setNdc = (e: PointerEvent) => {
            const rect = canvas.getBoundingClientRect();
            this.pointer.ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
        };
        on(canvas, "pointerdown", (e) => {
            if (!this.active || (e.pointerType === "mouse" && e.button !== 0)) return;
            canvas.setPointerCapture(e.pointerId);
            Object.assign(this.pointer, { down: true, holding: false, id: e.pointerId, at: performance.now(), x: e.clientX, y: e.clientY });
            setNdc(e);
        });
        on(canvas, "pointermove", (e) => {
            setNdc(e);
            if (this.pointer.down && e.pointerId === this.pointer.id) {
                if (Math.hypot(e.clientX - this.pointer.x, e.clientY - this.pointer.y) > 8) this.pointer.holding = true;
            } else if (e.pointerType === "mouse") {
                canvas.style.cursor = this.pickIsland() ? "pointer" : "";
            }
        });
        const release = (e: PointerEvent) => {
            if (!this.pointer.down || e.pointerId !== this.pointer.id) return;
            const tap = !this.pointer.holding && performance.now() - this.pointer.at < 250;
            this.pointer.down = false;
            this.pointer.holding = false;
            if (e.type === "pointercancel" || !tap) return;
            setNdc(e);
            // A tap on an island sails there; a tap on the water sails to that spot.
            const island = this.pickIsland();
            if (island) {
                this.sailTo(island);
            } else {
                const p = this.pointOnSea();
                if (p) this.auto = { x: p.x, z: p.z };
            }
            this.noteMove();
        };
        on(canvas, "pointerup", release);
        on(canvas, "pointercancel", release);
        on(canvas, "wheel", (e) => {
            this.zoomTarget = clamp(this.zoomTarget + e.deltaY * 0.0012, 0.6, 1.6);
        }, { passive: true });

        const resize = new ResizeObserver(() => this.resize());
        resize.observe(this.container);
        this.cleanup.push(() => resize.disconnect());

        // Day and night follow the page theme.
        const theme = new MutationObserver(() => {
            this.nightTarget = document.documentElement.classList.contains("dark") ? 1 : 0;
        });
        theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
        this.cleanup.push(() => theme.disconnect());
    }

    private pickIsland(): IslandId | null {
        this.raycaster.setFromCamera(this.pointer.ndc, this.camera);
        const hit = this.raycaster.intersectObjects(this.placed.map((p) => p.hit), false)[0];
        return (hit?.object.userData.island as IslandId) ?? null;
    }

    private pointOnSea() {
        this.raycaster.setFromCamera(this.pointer.ndc, this.camera);
        return this.raycaster.ray.intersectPlane(this.seaPlane, this.tmp);
    }

    private noteMove() {
        if (this.moved) return;
        this.moved = true;
        this.hooks.onMove();
    }

    private resize() {
        const w = this.container.clientWidth;
        const h = this.container.clientHeight;
        if (!w || !h) return;
        this.renderer.setSize(w, h);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
    }

    // ─── Frame ────────────────────────────────────────────────────────────────
    private loop = () => {
        this.raf = requestAnimationFrame(this.loop);
        const now = performance.now() / 1000;
        const dt = Math.min(now - this.last, 1 / 20);
        this.last = now;
        this.time += dt;
        this.update(dt);
        this.renderer.render(this.scene, this.camera);
        if (!this.ready && this.time > 0.3) this.markReady();
    };

    private markReady() {
        if (this.ready) return;
        this.ready = true;
        this.hooks.onReady();
    }

    private update(dt: number) {
        const t = this.time;
        sky.uTime.value = t;
        this.steer(dt);
        this.collide();
        const b = this.boat;
        b.ground += (Math.hypot(b.x - b.lastX, b.z - b.lastZ) / dt - b.ground) * damp(10, dt);
        b.lastX = b.x;
        b.lastZ = b.z;
        this.updateNear();
        this.animateBoat(dt);
        this.updateBuoys(dt);
        this.updateGulls(dt);
        this.updateBirds(t);
        this.life.update(t, dt, this.boat);
        this.updatePuffs(dt);
        this.updateRings(dt);
        this.updateWake(dt);
        this.updateMarker(dt);
        this.updateConfetti(dt);
        this.fireflies.update(t, this.night);
        for (const tick of this.kit.ticks) tick(t, dt);

        if (Math.abs(this.night - this.nightTarget) > 0.001) {
            this.night += (this.nightTarget - this.night) * damp(3, dt);
            this.applyPalette();
        }

        this.water.material.uniforms.uTime.value = t;
        this.water.position.set(Math.round(this.boat.x / this.waterCell) * this.waterCell, 0, Math.round(this.boat.z / this.waterCell) * this.waterCell);

        this.updateCamera(dt);
        this.updateLabels();
        this.hooks.onFrame(this.boat.x, this.boat.z, this.boat.heading);
    }

    // Turns keys, a held pointer or an auto-sail target into a direction and a
    // throttle, then moves the boat.
    private steer(dt: number) {
        const b = this.boat;
        let dx = 0;
        let dz = 0;
        let throttle = 0;

        const k = this.keys;
        const kx = (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0);
        const kz = (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) - (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0);
        if (kx || kz) {
            dx = kx;
            dz = kz;
            throttle = 1;
            this.noteMove();
        } else if (this.pointer.down && this.pointer.holding) {
            const p = this.pointOnSea();
            if (p) {
                dx = p.x - b.x;
                dz = p.z - b.z;
                const d = Math.hypot(dx, dz);
                throttle = d < 1.2 ? 0 : clamp(d / 7, 0.3, 1);
                this.auto = null;
                this.noteMove();
            }
        } else if (this.auto) {
            const { x, z } = this.auto;
            const d = Math.hypot(x - b.x, z - b.z);
            if (d < 1.4) {
                this.auto = null;
            } else {
                const dir = this.avoid(x, z, this.auto.island);
                dx = dir.x;
                dz = dir.z;
                throttle = clamp(d / 6, 0.3, 1);
            }
        }

        const boost = this.boost ? BOOST : 1;
        const before = b.speed;
        b.throttle = throttle;
        if (throttle > 0 && (dx || dz)) {
            const target = Math.atan2(-dx, -dz);
            const diff = wrap(target - b.heading);
            const step = clamp(diff, -TURN_RATE * dt, TURN_RATE * dt);
            // The water keeps the boat moving the way it was going: turning
            // the hull turns part of its speed sideways.
            const c = Math.cos(step);
            const s = Math.sin(step);
            const speed = b.speed * c - b.slip * s;
            b.slip = b.slip * c + b.speed * s;
            b.speed = speed;
            b.heading = wrap(b.heading + step);
            b.turn = step / dt;
            const align = Math.max(0, Math.cos(diff));
            const goal = MAX_SPEED * throttle * (0.25 + 0.75 * align) * boost;
            b.speed += (goal - b.speed) * damp(1.8, dt);
        } else {
            b.turn = 0;
            b.speed *= Math.exp(-dt * 0.9);
        }
        // The keel resists sliding sideways.
        b.slip *= Math.exp(-dt * 6);
        b.accel += ((b.speed - before) / dt - b.accel) * damp(5, dt);

        const fx = -Math.sin(b.heading);
        const fz = -Math.cos(b.heading);
        b.x += (fx * b.speed - fz * b.slip + b.driftX) * dt;
        b.z += (fz * b.speed + fx * b.slip + b.driftZ) * dt;
        b.driftX *= Math.exp(-dt * 2.5);
        b.driftZ *= Math.exp(-dt * 2.5);

        // Past the edge of the map, a current brings the boat back.
        const r = Math.hypot(b.x, b.z);
        if (r > SEA_EDGE) {
            const push = (r - SEA_EDGE) * 3 * dt;
            b.driftX -= (b.x / r) * push;
            b.driftZ -= (b.z / r) * push;
        }
    }

    // Direction to (x, z), bending around islands on the way.
    private avoid(x: number, z: number, target?: IslandId) {
        const b = this.boat;
        let tx = x - b.x;
        let tz = z - b.z;
        const len = Math.hypot(tx, tz) || 1;
        tx /= len;
        tz /= len;
        let dx = tx;
        let dz = tz;
        for (const p of this.placed) {
            const ox = b.x - p.def.x;
            const oz = b.z - p.def.z;
            const d = Math.hypot(ox, oz) || 1;
            const clear = p.def.r + (p.def.id === target ? 1.6 : 3.5);
            const reach = clear + 4;
            if (d > reach) continue;
            const w = (reach - d) / 4;
            dx += (ox / d) * w * 1.2;
            dz += (oz / d) * w * 1.2;
            // Slide round the side nearer the target.
            let sx = -oz / d;
            let sz = ox / d;
            if (sx * tx + sz * tz < 0) {
                sx = -sx;
                sz = -sz;
            }
            dx += sx * w * 0.9;
            dz += sz * w * 0.9;
        }
        return { x: dx, z: dz };
    }

    private collide() {
        const b = this.boat;
        const fx = -Math.sin(b.heading);
        const fz = -Math.cos(b.heading);
        const bounce = (nx: number, nz: number) => {
            // How fast the boat was heading into the obstacle.
            const into = -(fx * b.speed - fz * b.slip + b.driftX) * nx - (fz * b.speed + fx * b.slip + b.driftZ) * nz;
            if (into <= 0) return;
            b.speed *= 0.35;
            b.slip *= 0.35;
            b.driftX += nx * into * 0.6;
            b.driftZ += nz * into * 0.6;
            if (into > 2) {
                this.sound.bump(into);
                b.squash = Math.min(1, into / 7);
                if (!this.reducedMotion) this.shake = Math.min(0.5, into * 0.05);
                this.splash(b.x - nx * 0.9, b.z - nz * 0.9, Math.min(1, into / 8));
                if (this.coarse) navigator.vibrate?.(Math.round(Math.min(40, into * 5)));
            }
        };

        for (const p of this.placed) {
            const ox = b.x - p.def.x;
            const oz = b.z - p.def.z;
            const d = Math.hypot(ox, oz);
            // Up to the waterline, so the bow can nose onto the beach.
            const min = shoreRadius(p.index, b.x, b.z) + BOAT_RADIUS * 0.8;
            if (d < min && d > 0) {
                const nx = ox / d;
                const nz = oz / d;
                b.x = p.def.x + nx * min;
                b.z = p.def.z + nz * min;
                bounce(nx, nz);
            }
            // The dock, as a thick line.
            const { ax, az, bx, bz } = p.dock;
            const vx = bx - ax;
            const vz = bz - az;
            const s = clamp(((b.x - ax) * vx + (b.z - az) * vz) / (vx * vx + vz * vz), 0, 1);
            const cx = ax + vx * s;
            const cz = az + vz * s;
            const qx = b.x - cx;
            const qz = b.z - cz;
            const q = Math.hypot(qx, qz);
            const dockMin = 0.75 + BOAT_RADIUS * 0.8;
            if (q < dockMin && q > 0) {
                b.x = cx + (qx / q) * dockMin;
                b.z = cz + (qz / q) * dockMin;
                bounce(qx / q, qz / q);
            }
        }

        // Buoys get pushed; the boat barely slows.
        for (const u of this.buoys) {
            const ox = u.x - b.x;
            const oz = u.z - b.z;
            const d = Math.hypot(ox, oz);
            const min = BOAT_RADIUS + 0.5;
            if (d < min && d > 0) {
                const nx = ox / d;
                const nz = oz / d;
                u.x = b.x + nx * min;
                u.z = b.z + nz * min;
                const push = Math.max(1.5, b.speed * 0.9);
                u.vx += nx * push;
                u.vz += nz * push;
                u.spin += (Math.random() - 0.5) * 6;
                b.speed *= 0.92;
                if (push > 3) this.sound.bump(push * 0.4);
                if (push > 2 && this.time - this.bellAt > 0.6) {
                    this.bellAt = this.time;
                    this.sound.bell();
                    this.splash(u.x, u.z, Math.min(1, push / 10));
                }
            }
        }
    }

    private updateNear() {
        const b = this.boat;
        let near: IslandId | null = this.near;
        if (near) {
            const isl = this.placed.find((p) => p.def.id === near)!.def;
            if (Math.hypot(b.x - isl.x, b.z - isl.z) > isl.r + 7.5) near = null;
        }
        if (!near) {
            for (const p of this.placed) {
                if (Math.hypot(b.x - p.def.x, b.z - p.def.z) < p.def.r + 5) {
                    near = p.def.id;
                    break;
                }
            }
        }
        if (near === this.near) return;
        this.near = near;
        this.hooks.onNear(near);
        if (near && !this.visited.has(near)) {
            this.visited.add(near);
            const index = this.placed.findIndex((p) => p.def.id === near);
            this.sound.chime(index);
            if (near === "post") this.raiseMailFlag?.();
            this.hooks.onVisit(near);
        }
    }

    private animateBoat(dt: number) {
        const b = this.boat;
        const t = this.time;
        const fx = -Math.sin(b.heading);
        const fz = -Math.cos(b.heading);
        const sea = this.seaHeight;
        const h = sea(b.x, b.z);
        const bow = sea(b.x + fx, b.z + fz);
        const stern = sea(b.x - fx, b.z - fz);
        const right = sea(b.x - fz * 0.7, b.z + fx * 0.7);
        const left = sea(b.x + fz * 0.7, b.z - fx * 0.7);
        const speedK = b.speed / MAX_SPEED;
        // The bow rides up at speed and lifts as the boat accelerates, dipping
        // when it slows; the hull leans into turns.
        const pitch = Math.atan2(bow - stern, 2) + speedK * 0.07 + clamp(b.accel * 0.012, -0.07, 0.1);
        const roll = Math.atan2(right - left, 1.4) + clamp(b.turn * 0.075 * speedK, -0.26, 0.26);
        b.pitch += (pitch - b.pitch) * damp(6, dt);
        b.roll += (roll - b.roll) * damp(5, dt);

        const airborne = b.hop > 0;
        b.hopV -= 14 * dt;
        b.hop = Math.max(0, b.hop + b.hopV * dt);
        if (b.hop === 0) b.hopV = Math.max(0, b.hopV);
        if (airborne && b.hop === 0) {
            b.squash = 0.6;
            this.splash(b.x, b.z, 0.55);
        }
        b.squash *= Math.exp(-dt * 6);

        b.group.position.set(b.x, h - 0.02 + b.hop, b.z);
        b.group.rotation.set(b.pitch, b.heading, b.roll);
        const sq = b.squash * Math.sin(t * 30) * 0.5 + b.squash * 0.5;
        b.group.scale.set(1 + sq * 0.12, 1 - sq * 0.2, 1 + sq * 0.12);

        // The propeller spins with the throttle, the rudder follows the
        // turn, and the flag streams harder the faster the boat goes.
        const { propeller, rudder, flag, pool } = this.parts;
        propeller.rotation.z += dt * (b.throttle > 0 ? 8 + b.speed * 3 : b.speed * 1.5);
        rudder.rotation.y += (clamp(-b.turn * 0.22, -0.55, 0.55) - rudder.rotation.y) * damp(8, dt);
        const flagPos = flag.geometry.attributes.position as BufferAttribute;
        const wind = 0.035 + Math.min(1.4, speedK) * 0.05;
        for (let i = 0; i < flagPos.count; i++) {
            const along = this.flagRest[i * 3 + 2];
            flagPos.setX(i, Math.sin(along * 14 - t * (9 + b.speed)) * wind * (along / 0.36));
        }
        flagPos.needsUpdate = true;
        // The searchlight's pool lies on the water ahead.
        const px = b.x + fx * 5.2;
        const pz = b.z + fz * 5.2;
        pool.position.set(px, sea(px, pz) + 0.12, pz);
        pool.rotation.set(-Math.PI / 2, b.heading, 0);
        pool.visible = this.night > 0.05;

        // The engine note follows the speed.
        this.sound.engine(this.active ? Math.min(1.5, b.speed / MAX_SPEED) : -1);

        // Spray off the bow at speed, more with boost.
        const sprayK = (Math.min(b.speed, b.ground) - 3.5) / (MAX_SPEED * BOOST - 3.5);
        if (!this.reducedMotion && sprayK > 0 && b.hop === 0) {
            this.sprayDue += dt * (18 + sprayK * 110);
            while (this.sprayDue >= 1) {
                this.sprayDue -= 1;
                const s = Math.random() < 0.5 ? -1 : 1;
                const x = b.x + fx * 1.15 - fz * s * 0.32;
                const z = b.z + fz * 1.15 + fx * s * 0.32;
                const out = (1 + Math.random() * 1.8) * (0.5 + sprayK);
                const carry = b.speed * (0.45 + Math.random() * 0.2);
                this.spray.emit(
                    x,
                    sea(x, z) + 0.12,
                    z,
                    -fz * s * out + fx * carry,
                    (1.4 + Math.random() * 1.8) * (0.6 + sprayK),
                    fx * s * out + fz * carry,
                    1.6 + Math.random() * 1.6,
                    0.5 + Math.random() * 0.3,
                );
            }
        } else {
            this.sprayDue = 0;
        }

        // Puffs of smoke, quicker at speed.
        this.puffTimer -= dt;
        if (this.puffTimer <= 0) {
            this.spawnPuff(0);
            this.puffTimer = 0.45 - Math.min(0.3, b.speed * 0.025) - (this.boost ? 0.06 : 0);
        }
    }

    private spawnPuff(delay: number) {
        const p = this.puffs.find((q) => !q.mesh.visible);
        if (!p) return;
        this.boat.chimney.getWorldPosition(this.tmp);
        p.mesh.position.set(this.tmp.x, this.tmp.y + 0.6, this.tmp.z);
        p.age = -delay;
        // Short-lived at speed, so the boat doesn't leave a line of puffs behind it.
        p.life = (1.6 + Math.random() * 0.6) * (1 - Math.min(0.55, this.boat.speed * 0.065));
        p.vx = (Math.random() - 0.5) * 0.3 + Math.sin(this.boat.heading) * this.boat.speed * 0.15;
        p.vy = 1.2 + Math.random() * 0.5;
        p.vz = (Math.random() - 0.5) * 0.3 + Math.cos(this.boat.heading) * this.boat.speed * 0.15;
        p.mesh.visible = true;
        p.mesh.scale.setScalar(0.001);
    }

    private updatePuffs(dt: number) {
        for (const p of this.puffs) {
            if (!p.mesh.visible) continue;
            p.age += dt;
            if (p.age < 0) continue;
            if (p.age > p.life) {
                p.mesh.visible = false;
                continue;
            }
            p.mesh.position.x += p.vx * dt;
            p.mesh.position.y += p.vy * dt;
            p.mesh.position.z += p.vz * dt;
            const k = p.age / p.life;
            p.mesh.scale.setScalar(Math.min(1, k * 5) * (0.7 + k * 1.6));
            // Thinner at speed, so the smoke trails off instead of dotting the sea.
            p.mesh.material.opacity = 0.7 * (1 - k) * (1 - k) * (1 - Math.min(0.45, (this.boat.speed / MAX_SPEED) * 0.35));
            p.mesh.rotation.y += dt;
        }
    }

    private spawnRing(x: number, z: number, size = 1) {
        const r = this.rings.reduce((a, c) => (c.age > a.age ? c : a));
        Object.assign(r, { age: 0, x, z, size });
        r.mesh.visible = true;
    }

    // White water at (x, z): a ring, a burst of spray and a splash sound,
    // quieter the further it is from the boat. strength 0..1.
    private splash(x: number, z: number, strength: number) {
        this.spawnRing(x, z, 0.6 + strength * 0.8);
        if (!this.reducedMotion) this.spray.burst(x, this.seaHeight(x, z) + 0.05, z, strength);
        const loud = strength * clamp(1 - Math.hypot(x - this.boat.x, z - this.boat.z) / 35, 0, 1);
        if (loud > 0.03 && this.time - this.splashAt > 0.08) {
            this.splashAt = this.time;
            this.sound.splash(loud);
        }
    }

    // The height of the water at (x, z): the waves, calmer over the shallows.
    private readonly seaHeight = (x: number, z: number) => waveHeight(x, z, this.time, this.amp * shoalDamp(floorAt(x, z)));

    private updateRings(dt: number) {
        for (const r of this.rings) {
            if (!r.mesh.visible) continue;
            r.age += dt;
            const k = r.age / 0.9;
            if (k >= 1) {
                r.mesh.visible = false;
                continue;
            }
            r.mesh.position.set(r.x, 0, r.z);
            r.mesh.scale.setScalar((1 + k * 2.6) * r.size);
            r.material.uniforms.uOpacity.value = (1 - k) * 0.9;
        }
    }

    private updateWake(dt: number) {
        const b = this.boat;
        const fx = -Math.sin(b.heading);
        const fz = -Math.cos(b.heading);
        const strength = b.hop > 0.05 ? 0 : clamp(Math.min(b.speed, b.ground) / MAX_SPEED, 0, 1);
        this.trail.update(this.time, dt, b.x - fx * 1.05, b.z - fz * 1.05, -fz, fx, strength);
        this.spray.update(dt);
    }

    // Shows where a tap sent the boat, until it arrives.
    private updateMarker(dt: number) {
        const m = this.marker;
        const target = this.auto;
        if (target && (target.x !== m.x || target.z !== m.z)) {
            m.x = target.x;
            m.z = target.z;
            m.age = 0;
        }
        m.show += ((target ? 1 : 0) - m.show) * damp(target ? 10 : 6, dt);
        m.mesh.visible = m.show > 0.01;
        if (!m.mesh.visible) return;
        m.age += dt;
        const pop = 1 + Math.max(0, 1 - m.age / 0.35) * 0.8;
        const pulse = this.reducedMotion ? 1 : 1 + Math.sin(m.age * 5) * 0.08;
        m.mesh.scale.setScalar(pop * pulse);
        m.mesh.position.set(m.x, 0, m.z);
        m.material.uniforms.uOpacity.value = m.show * 0.85;
    }

    private updateBuoys(dt: number) {
        const t = this.time;
        for (const u of this.buoys) {
            u.x += u.vx * dt;
            u.z += u.vz * dt;
            u.vx *= Math.exp(-dt * 1.2);
            u.vz *= Math.exp(-dt * 1.2);
            u.spin *= Math.exp(-dt * 1.5);
            for (const p of this.placed) {
                const ox = u.x - p.def.x;
                const oz = u.z - p.def.z;
                const d = Math.hypot(ox, oz);
                const min = shoreRadius(p.index, u.x, u.z) + 0.6;
                if (d < min && d > 0) {
                    u.x = p.def.x + (ox / d) * min;
                    u.z = p.def.z + (oz / d) * min;
                    u.vx *= -0.4;
                    u.vz *= -0.4;
                }
            }
            const h = this.seaHeight(u.x, u.z);
            u.group.position.set(u.x, h - 0.15, u.z);
            u.group.rotation.set(Math.sin(t * 1.3 + u.phase) * 0.12 + u.vz * 0.05, u.group.rotation.y + u.spin * dt, Math.cos(t * 1.1 + u.phase) * 0.12 - u.vx * 0.05);
        }
    }

    private updateBirds(t: number) {
        for (const bd of this.birds) {
            const a = t * bd.speed + bd.phase;
            bd.group.position.set(bd.cx + Math.cos(a) * bd.radius, bd.height + Math.sin(t * 0.7 + bd.phase) * 0.5, bd.cz + Math.sin(a) * bd.radius);
            // Face along the circle.
            const tx = -Math.sin(a) * Math.sign(bd.speed);
            const tz = Math.cos(a) * Math.sign(bd.speed);
            bd.group.rotation.set(0, Math.atan2(-tx, -tz), Math.sign(bd.speed) * 0.25);
            const flapping = Math.sin(t * 0.6 + bd.phase) > -0.2 ? 1 : 0.15;
            const flap = Math.sin(t * 9 + bd.phase) * 0.55 * flapping;
            bd.wings[0].rotation.z = flap;
            bd.wings[1].rotation.z = -flap;
        }
    }

    private updateGulls(dt: number) {
        const b = this.boat;
        const t = this.time;
        for (const g of this.gulls) {
            const u = g.buoy;
            u.group.updateMatrixWorld();
            const perch = u.group.localToWorld(this.tmp.set(0, 1.3, 0));
            const near = Math.hypot(b.x - u.x, b.z - u.z);
            g.t += dt;
            const flap = (rate: number, size: number) => {
                const f = Math.sin(t * rate + g.phase) * size;
                g.wings[0].rotation.z = f;
                g.wings[1].rotation.z = -f;
            };

            if (g.state === "perched") {
                g.group.position.copy(perch);
                g.group.rotation.set(u.group.rotation.x, g.phase, u.group.rotation.z);
                // Wings folded, with a shuffle now and then.
                const shuffle = Math.max(0, Math.sin(t * 0.9 + g.phase * 3) - 0.96) * 12;
                g.wings[0].rotation.z = 1.25 - shuffle;
                g.wings[1].rotation.z = -1.25 + shuffle;
                if (near < 4.5 && g.t > 2 && this.active) {
                    g.state = "flying";
                    g.t = 0;
                    if (t - this.gullAt > 1.5) {
                        this.gullAt = t;
                        this.sound.gull();
                    }
                }
                continue;
            }

            // Fly up and circle over the buoy.
            const a = g.phase + g.t * 1.1;
            const radius = Math.min(4.5, g.t * 4);
            const lift = Math.min(1, g.t / 1.6);
            const fly = this.tmp.set(u.x + Math.cos(a) * radius, perch.y + lift * lift * (3 - 2 * lift) * 3 + Math.sin(g.t * 1.7) * 0.25, u.z + Math.sin(a) * radius);
            if (g.state === "flying") {
                g.group.position.copy(fly);
                g.group.rotation.set(0, Math.atan2(Math.sin(a), -Math.cos(a)), 0.3);
                flap(14, 0.7);
                if (g.t > 7 && near > 8) {
                    g.state = "landing";
                    g.from.copy(fly);
                    g.t = 0;
                }
                continue;
            }

            // Glide back down to the buoy.
            u.group.localToWorld(this.tmp.set(0, 1.3, 0));
            const k = Math.min(1, g.t / 1.8);
            const e = k * k * (3 - 2 * k);
            const dx = this.tmp.x - g.group.position.x;
            const dz = this.tmp.z - g.group.position.z;
            g.group.position.lerpVectors(g.from, this.tmp, e);
            if (Math.hypot(dx, dz) > 0.05) g.group.rotation.set(0.15 * (1 - k), Math.atan2(-dx, -dz), 0);
            flap(k < 0.6 ? 9 : 16, k < 0.6 ? 0.3 : 0.6);
            if (k >= 1) {
                g.state = "perched";
                g.t = 0;
            }
        }
    }

    private updateConfetti(dt: number) {
        const c = this.confetti;
        if (c.age > 4) {
            c.mesh.visible = false;
            return;
        }
        c.age += dt;
        c.mesh.visible = true;
        for (let i = 0; i < CONFETTI_COUNT; i++) {
            c.vel[i * 3 + 1] -= 9 * dt;
            for (let j = 0; j < 3; j++) {
                c.vel[i * 3 + j] *= Math.exp(-dt * 1.2);
                c.pos[i * 3 + j] += c.vel[i * 3 + j] * dt;
            }
            c.rot[i] += dt * 6;
            this.dummy.position.set(c.pos[i * 3], Math.max(c.pos[i * 3 + 1], 0.1), c.pos[i * 3 + 2]);
            this.dummy.rotation.set(c.rot[i], c.rot[i] * 0.7, 0);
            this.dummy.scale.setScalar(c.age > 3 ? Math.max(0, 4 - c.age) : 1);
            this.dummy.updateMatrix();
            c.mesh.setMatrixAt(i, this.dummy.matrix);
        }
        c.mesh.instanceMatrix.needsUpdate = true;
    }

    private updateCamera(dt: number) {
        const b = this.boat;
        const fx = -Math.sin(b.heading);
        const fz = -Math.cos(b.heading);
        // Look a little ahead of the boat, more at speed, and lean toward the
        // island it is visiting.
        // Phones lean further, since a narrow view crops the island sooner.
        const aspect = this.camera.aspect;
        let goalX = b.x + fx * b.speed * 0.45;
        let goalZ = b.z + fz * b.speed * 0.45;
        const near = this.near && this.placed.find((p) => p.def.id === this.near);
        if (near) {
            const lean = aspect < 0.8 ? 0.7 : 0.4;
            goalX += (near.def.x - goalX) * lean;
            goalZ += (near.def.z - goalZ) * lean;
        }
        const k = damp(2.6, dt);
        this.camTarget.x += (goalX - this.camTarget.x) * k;
        this.camTarget.z += (goalZ - this.camTarget.z) * k;
        this.zoom += (this.zoomTarget - this.zoom) * damp(1.6, dt);

        // Taller screens see more sea around the boat.
        const fit = aspect < 0.8 ? 1.75 : aspect < 1.2 ? 1.25 : 1;
        const d = this.zoom * fit;
        // Haze starts further out when the camera is further back, so a
        // phone's wider view doesn't wash out the island in front of it.
        const fogK = Math.max(1, d / 1.12);
        const wu = this.water.material.uniforms;
        this.fog.near = wu.uFogNear.value = FOG_NEAR * fogK;
        this.fog.far = wu.uFogFar.value = FOG_FAR * fogK;
        this.shake *= Math.exp(-dt * 8);
        const sx = (Math.random() - 0.5) * this.shake;
        const sy = (Math.random() - 0.5) * this.shake;
        this.camera.position.set(this.camTarget.x + CAMERA_OFFSET.x * d + sx, CAMERA_OFFSET.y * d + sy, this.camTarget.z + CAMERA_OFFSET.z * d);
        this.camera.lookAt(this.camTarget.x, 0.6, this.camTarget.z);
        // A slightly wider view at speed.
        if (!this.reducedMotion) {
            const fov = 40 + Math.min(1.5, b.speed / MAX_SPEED) * 3;
            if (Math.abs(fov - this.camera.fov) > 0.01) {
                this.camera.fov += (fov - this.camera.fov) * damp(3, dt);
                this.camera.updateProjectionMatrix();
            }
        }

        const s = this.shift;
        const ks = damp(4, dt);
        s.x += (s.tx - s.x) * ks;
        s.y += (s.ty - s.y) * ks;
        if (Math.abs(s.x) < 0.5 && Math.abs(s.y) < 0.5 && !s.tx && !s.ty) {
            if (this.camera.view?.enabled) this.camera.clearViewOffset();
        } else {
            const w = this.container.clientWidth;
            const h = this.container.clientHeight;
            this.camera.setViewOffset(w, h, -s.x, s.y, w, h);
        }

        // The sun's shadow box travels with the view.
        this.sun.position.set(this.camTarget.x - 18, 30, this.camTarget.z + 19);
        this.sun.target.position.set(this.camTarget.x, 0, this.camTarget.z);
    }

    private updateLabels() {
        const w = this.container.clientWidth;
        const h = this.container.clientHeight;
        for (const p of this.placed) {
            const el = this.labels.get(p.def.id);
            if (!el) continue;
            const v = this.tmp.copy(p.label).project(this.camera);
            const visible = v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15;
            if (!visible) {
                el.style.opacity = "0";
                el.style.pointerEvents = "none";
                continue;
            }
            const x = (v.x * 0.5 + 0.5) * w;
            const y = (-v.y * 0.5 + 0.5) * h;
            const dist = Math.hypot(p.def.x - this.camTarget.x, p.def.z - this.camTarget.z);
            // Fade with distance, and as the label slides under the top bar.
            const fade = (1 - clamp((dist - 48) / 24, 0, 1)) * clamp((y - 64) / 36, 0, 1);
            el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
            el.style.opacity = fade.toFixed(2);
            el.style.pointerEvents = fade > 0.3 ? "auto" : "none";
        }
    }

    private applyPalette() {
        const n = this.night;
        const mix = (a: Color, b: Color, out: Color) => out.lerpColors(a, b, n);
        const lerp = (a: number, b: number) => a + (b - a) * n;
        const skyColor = mix(DAY.sky, NIGHT.sky, new Color());
        this.scene.background = skyColor;
        this.fog.color.copy(skyColor);
        const u = this.water.material.uniforms;
        mix(DAY.deep, NIGHT.deep, u.uDeep.value);
        mix(DAY.shallow, NIGHT.shallow, u.uShallow.value);
        mix(DAY.foam, NIGHT.foam, u.uFoam.value);
        u.uCaustic.value = lerp(0.55, 0.1);
        mix(DAY.sun, NIGHT.sun, u.uSunColor.value);
        (u.uFogColor.value as Color).copy(skyColor);
        mix(DAY.hemiSky, NIGHT.hemiSky, this.hemi.color);
        mix(DAY.hemiGround, NIGHT.hemiGround, this.hemi.groundColor);
        this.hemi.intensity = lerp(DAY.hemi, NIGHT.hemi);
        mix(DAY.sun, NIGHT.sun, this.sun.color);
        this.sun.intensity = lerp(DAY.sunI, NIGHT.sunI);
        for (const g of this.kit.glows) g.emissiveIntensity = lerp(DAY.glow, NIGHT.glow);
        if (this.beamMaterial) this.beamMaterial.opacity = lerp(DAY.beam, NIGHT.beam);
        // The wake and spray glow faintly at night, like plankton in the water.
        mix(DAY.wake, NIGHT.wake, this.trail.color);
        mix(DAY.wake, NIGHT.wake, this.spray.color);
        mix(DAY.wake, NIGHT.wake, this.marker.material.uniforms.uColor.value);
        for (const r of this.rings) r.material.uniforms.uColor.value.copy(this.marker.material.uniforms.uColor.value);
        this.parts.light.cone.opacity = 0.22 * n;
        this.parts.light.pool.opacity = 0.2 * n;
        // Cloud shadows are fainter by moonlight.
        sky.uCloud.value = 0.22 * (1 - 0.6 * n);
    }
}
