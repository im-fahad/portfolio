// The islands of /play: where each one sits on the sea and what it is about.
// Shared by the 3D world (world.ts) and the page around it (Play.tsx), so the
// map, the labels and the cards always agree. Content itself comes from
// ../editorial/content.ts.
import { projects, type Project } from "../editorial/content";

export type IslandId = "home" | "ideeza" | "owndesk" | "ownspace" | "accessify" | "harbor" | "lighthouse" | "post";

export interface Island {
    id: IslandId;
    // Label above the island and in the places list.
    name: string;
    // One line under the name in the places list.
    hint: string;
    // Position on the sea (x right, z toward the camera) and radius, in world units.
    x: number;
    z: number;
    r: number;
    // How high the label floats, above the tallest prop.
    labelY: number;
    // The project shown in the card, for project islands.
    project?: Project;
}

const project = (name: string) => {
    const found = projects.find((p) => p.name === name);
    if (!found) throw new Error(`No project named ${name}`);
    return found;
};

// Home sits in the middle; the others ring it about 40 units out, so any of
// them is a few seconds' sail away.
export const islands: Island[] = [
    { id: "home", name: "Home", hint: "Who I am", x: 0, z: 0, r: 5.5, labelY: 6.2 },
    { id: "ideeza", name: "IDEEZA", hint: "Agentic AI platform", x: -23, z: -33, r: 7.5, labelY: 8.6, project: project("IDEEZA") },
    { id: "owndesk", name: "OwnDesk", hint: "Private remote desktop", x: 14, z: -38, r: 6.5, labelY: 7.8, project: project("OwnDesk") },
    { id: "ownspace", name: "OwnSpace", hint: "Offline Mac cleaner", x: 39, z: -10, r: 6, labelY: 7.4, project: project("OwnSpace") },
    { id: "lighthouse", name: "Experience", hint: "8+ years, 2017 to now", x: 31, z: 26, r: 5.5, labelY: 10.5 },
    { id: "post", name: "Contact", hint: "Say hello", x: 0, z: 40, r: 5.5, labelY: 5.8 },
    { id: "harbor", name: "Open source", hint: "npm packages", x: -31, z: 26, r: 6, labelY: 7.6 },
    { id: "accessify", name: "Accessify", hint: "Accessibility widget", x: -39, z: -10, r: 6, labelY: 8.4, project: project("Accessify") },
];

export const islandById = (id: IslandId) => islands.find((i) => i.id === id)!;
