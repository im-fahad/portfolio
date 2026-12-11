"use client";

// A field of faint dots behind the page that changes shape as you scroll:
// idea → circuit → gear (see particleShapes.ts). The dots move away from the cursor.
//
// One Points mesh carries all three shapes as attributes; the vertex shader
// blends between them, so a frame costs one draw call and no work per point
// in JavaScript. With "reduce motion" on, it draws a single still frame.

import { useEffect, useRef } from "react";
import {
    AdditiveBlending, BufferAttribute, BufferGeometry, PerspectiveCamera, Points,
    Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer,
} from "three";
import { buildShapes } from "./particleShapes";

const POINT_COUNT = 4500;
const FOV = 35;
const CAMERA_Z = 10;
// A section's morph runs over this much scrolling (a fraction of the viewport
// height) and is done once its top is this far from the top of the window, so
// the nav's jump links land on a finished shape.
const MORPH_SPAN = 0.5;
const MORPH_DONE_AT = 0.15;

const vertexShader = /* glsl */ `
uniform float uTime;
uniform float uMorph;
uniform vec2 uView;
uniform vec3 uCenter;
uniform float uScale;
uniform vec2 uMouse;
uniform float uMouseStrength;
uniform float uAspect;
uniform float uPixelRatio;

attribute vec3 aCircuit;
attribute vec3 aGear;
attribute float aSeed;

varying float vAlpha;

mat3 rotateX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rotateY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 rotateZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }

void main() {
    // 1. Idea: loose dots across the whole view, drifting slowly. "position" holds the idea shape.
    vec3 idea = position * vec3(uView * 1.1, 4.0);
    idea.x += sin(uTime * 0.13 + aSeed * 40.0) * 0.15;
    idea.y += cos(uTime * 0.11 + aSeed * 57.0) * 0.15;

    // 2. Circuit: the board, tilted back and turned a little to show depth.
    vec3 circuit = rotateY(0.32) * rotateX(-0.6) * aCircuit * uScale + uCenter;

    // 3. Gear: tilted toward the viewer, turning slowly on its axle.
    vec3 gear = rotateY(0.5) * rotateX(-0.75) * rotateZ(uTime * 0.12) * aGear * uScale + uCenter;

    // Each point sets off a little earlier or later than its neighbours.
    float stagger = 0.6;
    float toCircuit = smoothstep(0.0, 1.0, clamp(uMorph * (1.0 + stagger) - aSeed * stagger, 0.0, 1.0));
    float toGear = smoothstep(0.0, 1.0, clamp((uMorph - 1.0) * (1.0 + stagger) - aSeed * stagger, 0.0, 1.0));
    vec3 pos = mix(mix(idea, circuit, toCircuit), gear, toGear);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    // Push points away from the cursor, in screen space.
    vec2 ndc = gl_Position.xy / gl_Position.w;
    vec2 away = (ndc - uMouse) * vec2(uAspect, 1.0);
    float dist = length(away);
    float near = uMouseStrength * (1.0 - smoothstep(0.0, 0.3, dist));
    if (dist > 0.0001) ndc += away / dist * near * 0.06 / vec2(uAspect, 1.0);
    gl_Position.xy = ndc * gl_Position.w;

    gl_PointSize = (1.4 + aSeed * 1.6) * uPixelRatio * (${CAMERA_Z.toFixed(1)} / -mv.z);
    vAlpha = (0.25 + 0.35 * fract(aSeed * 7.31))
        * (0.8 + 0.2 * sin(uTime * 1.5 + aSeed * 60.0))
        * (1.0 + near * 1.5);
}
`;

const fragmentShader = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;

void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(uColor, vAlpha * (1.0 - smoothstep(0.2, 0.5, d)));
}
`;

interface ParticleFieldProps {
    // Section ids; the field moves to its next shape as each one scrolls in.
    morphAt: string[];
    // Element the circuit and gear are centered on.
    anchorId: string;
}

export default function ParticleField({ morphAt, anchorId }: Readonly<ParticleFieldProps>) {
    const hostRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const host = hostRef.current;
        if (!host) return;

        let renderer: WebGLRenderer;
        try {
            renderer = new WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" });
        } catch {
            return; // No WebGL: the page just has no field.
        }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        renderer.setClearColor(0x000000, 0);
        host.appendChild(renderer.domElement);

        const shapes = buildShapes(POINT_COUNT);
        const geometry = new BufferGeometry();
        geometry.setAttribute("position", new BufferAttribute(shapes.idea, 3));
        geometry.setAttribute("aCircuit", new BufferAttribute(shapes.circuit, 3));
        geometry.setAttribute("aGear", new BufferAttribute(shapes.gear, 3));
        geometry.setAttribute("aSeed", new BufferAttribute(shapes.seeds, 1));

        const uniforms = {
            uTime: { value: 0 },
            uMorph: { value: 0 },
            uView: { value: new Vector2(1, 1) },
            uCenter: { value: new Vector3() },
            uScale: { value: 1 },
            uMouse: { value: new Vector2() },
            uMouseStrength: { value: 0 },
            uAspect: { value: 1 },
            uPixelRatio: { value: renderer.getPixelRatio() },
            // neutral-100, the page's soft white. Written to the canvas as-is (sRGB).
            uColor: { value: new Vector3(0.96, 0.96, 0.96) },
        };
        const material = new ShaderMaterial({
            uniforms, vertexShader, fragmentShader,
            transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending,
        });
        const points = new Points(geometry, material);
        points.frustumCulled = false; // The shader moves every point, so the bounds are meaningless.
        const scene = new Scene();
        scene.add(points);
        const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
        camera.position.z = CAMERA_Z;

        // ─── Layout: canvas size, shape placement, scroll ranges ──────────────
        let ranges: { start: number; end: number }[] = [];
        const size = new Vector2();
        const layout = () => {
            const width = window.innerWidth;
            const height = window.innerHeight;
            // The content observer also lands here; only resize the canvas when the window changed.
            if (renderer.getSize(size).x !== width || size.y !== height) {
                renderer.setSize(width, height);
                camera.aspect = width / height;
                camera.updateProjectionMatrix();
            }

            const viewH = 2 * Math.tan((FOV * Math.PI) / 360) * CAMERA_Z;
            const viewW = viewH * camera.aspect;
            uniforms.uView.value.set(viewW, viewH);
            uniforms.uAspect.value = camera.aspect;

            // Place the circuit and gear in the anchor's empty lower-right area:
            // right of the nav and below the skill pills, so they cross no text.
            const anchor = document.getElementById(anchorId)?.getBoundingClientRect()
                ?? { left: 0, top: 0, width: width * 0.5, height };
            const radius = Math.min(anchor.width * 0.31, height * 0.19); // in CSS px
            const cx = anchor.left + anchor.width * 0.64;
            const cy = Math.min(Math.max(anchor.top + anchor.height * 0.6, height * 0.4), height * 0.65);
            const worldPerPx = viewH / height;
            uniforms.uCenter.value.set((cx - width / 2) * worldPerPx, (height / 2 - cy) * worldPerPx, 0);
            uniforms.uScale.value = radius * worldPerPx;

            // Ranges are in scrollY. The last morph must finish by the bottom of
            // the page, and the first must not start at the very top of it.
            const maxScroll = document.documentElement.scrollHeight - height;
            ranges = morphAt.flatMap((id) => {
                const el = document.getElementById(id);
                if (!el) return [];
                const top = el.getBoundingClientRect().top + window.scrollY;
                const end = Math.max(1, Math.min(top - height * MORPH_DONE_AT, maxScroll));
                const start = Math.min(Math.max(end - height * MORPH_SPAN, end * 0.3), end - 1);
                return [{ start, end }];
            });
        };

        // 0 = idea, 1 = circuit, 2 = gear, with fractions in between.
        const targetMorph = () => {
            const y = window.scrollY;
            return ranges.reduce((m, r) => m + Math.min(1, Math.max(0, (y - r.start) / (r.end - r.start))), 0);
        };

        const render = () => renderer.render(scene, camera);

        // ─── Animation ────────────────────────────────────────────────────────
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const mouse = new Vector2(); // Target position, in normalized device coordinates.
        let mouseActive = 0;
        let morph = 0;
        let frame = 0;
        let last = 0;

        const tick = (now: number) => {
            const dt = Math.min((now - last) / 1000, 0.1);
            last = now;
            const ease = (rate: number) => 1 - Math.exp(-dt * rate);

            morph += (targetMorph() - morph) * ease(4);
            uniforms.uMorph.value = morph;
            uniforms.uTime.value += dt;
            // Snap to the cursor when it first arrives, then follow it smoothly.
            if (uniforms.uMouseStrength.value < 0.01) uniforms.uMouse.value.copy(mouse);
            else uniforms.uMouse.value.lerp(mouse, ease(10));
            uniforms.uMouseStrength.value += (mouseActive - uniforms.uMouseStrength.value) * ease(4);

            render();
            frame = requestAnimationFrame(tick);
        };
        const start = () => {
            if (frame || reduceMotion) return;
            last = performance.now();
            frame = requestAnimationFrame(tick);
        };
        const stop = () => {
            cancelAnimationFrame(frame);
            frame = 0;
        };

        // ─── Events ───────────────────────────────────────────────────────────
        const onPointerMove = (e: PointerEvent) => {
            mouse.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);
            mouseActive = 1;
        };
        const onPointerLeave = () => {
            mouseActive = 0;
        };
        const onResize = () => {
            layout();
            if (reduceMotion) render(); // Resizing clears the canvas; the loop would redraw it.
        };
        const onVisibility = () => (document.hidden ? stop() : start());

        window.addEventListener("resize", onResize);
        // Content height changes as images load, which moves the section ranges.
        const resizeObserver = new ResizeObserver(onResize);
        resizeObserver.observe(document.body);
        document.addEventListener("visibilitychange", onVisibility);
        if (!reduceMotion) {
            window.addEventListener("pointermove", onPointerMove, { passive: true });
            document.documentElement.addEventListener("pointerleave", onPointerLeave);
        }

        layout();
        morph = targetMorph();
        uniforms.uMorph.value = morph;
        render();
        host.style.opacity = "1"; // Fades in, unless motion is reduced.
        if (!document.hidden) start();

        return () => {
            stop();
            window.removeEventListener("resize", onResize);
            resizeObserver.disconnect();
            document.removeEventListener("visibilitychange", onVisibility);
            window.removeEventListener("pointermove", onPointerMove);
            document.documentElement.removeEventListener("pointerleave", onPointerLeave);
            geometry.dispose();
            material.dispose();
            renderer.dispose();
            renderer.domElement.remove();
        };
    }, [morphAt, anchorId]);

    return (
        <div
            ref={hostRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 opacity-0 motion-safe:transition-opacity motion-safe:duration-1000"
        />
    );
}
