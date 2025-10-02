import { App } from "../core/App";
import * as THREE from 'three';
import type { SampleHeightFn } from "./TerrainSystem";


export class RoadSystem {
    root = new THREE.Group();

    private app: App;
    private sampleHeight: SampleHeightFn;

    constructor(app: App, sampleHeight: SampleHeightFn) {
        this.app = app;
        this.sampleHeight = sampleHeight;
    }

    async init() {
        //TODO: Use ResourceManager
        const geojson = await (await fetch('/src/assets/data/roads.geojson')).json();

        for (const f of geojson.features ?? []) {
            if (f.geometry?.type !== 'LineString') continue;
            const pts = f.geometry.coordinates as [number, number][];
            this.root.add(this.buildRoadMesh(pts, 1.5));
        }

        this.app.scene.add(this.root)
    }

    private buildRoadMesh(points: [number, number][], halfWidth: number): THREE.Mesh {
        //TODO: Make better
        const verts: number[] = [];
        const indices: number[] = [];
        const uvs: number[] = [];

        const elev = 0.5; // small lift above terrain to avoid z-fighting

        // Helpers operating in XZ plane
        const getXZ = (i: number) => {
            const clamped = Math.max(0, Math.min(points.length - 1, i));
            const p = points[clamped];
            return new THREE.Vector2(p[0], p[1]); // x,z
        };

        // Build left/right edge arrays, sampling height at the offset positions
        const left: THREE.Vector3[] = [];
        const right: THREE.Vector3[] = [];

        for (let i = 0; i < points.length; i++) {
            const p = getXZ(i);
            const prev = getXZ(i - 1);
            const next = getXZ(i + 1);

            // Tangent in XZ (use prev→next to stabilize corners)
            const t = next.clone().sub(prev);
            t.normalize(); // Vector2

            // Lateral (perpendicular) in XZ
            const n = new THREE.Vector2(-t.y, t.x); // rotate +90°

            // Offset XZ for edges
            const lXZ = p.clone().addScaledVector(n, halfWidth);
            const rXZ = p.clone().addScaledVector(n, -halfWidth);

            // Sample height at each edge (not at the center)
            const ly = this.sampleHeight(lXZ.x, lXZ.y) + elev;
            const ry = this.sampleHeight(rXZ.x, rXZ.y) + elev;

            left.push(new THREE.Vector3(lXZ.x, ly, lXZ.y));
            right.push(new THREE.Vector3(rXZ.x, ry, rXZ.y));
        }

        // Build quads between successive cross-sections
        // (For simplicity we duplicate vertices per segment; you can switch to a strip if you like.)
        for (let i = 0; i < left.length - 1; i++) {
            const a = left[i], b = right[i];
            const c = left[i + 1], d = right[i + 1];

            const base = i * 4;

            // positions
            verts.push(
                a.x, a.y, a.z,
                b.x, b.y, b.z,
                c.x, c.y, c.z,
                d.x, d.y, d.z
            );

            // simple UVs (u across, v along). You can scale v by world distance for nicer tiling.
            uvs.push(
                0, i,  // a
                1, i,  // b
                0, i + 1,// c
                1, i + 1 // d
            );

            // two triangles
            indices.push(
                base + 0, base + 2, base + 1,
                base + 2, base + 3, base + 1
            );
        }

        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        g.setIndex(indices);
        g.computeVertexNormals();

        const m = new THREE.MeshStandardMaterial({
            color: 0xff66ff,
            roughness: 0.95,
            metalness: 0.0,
        });

        const mesh = new THREE.Mesh(g, m);
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        return mesh;
    }

    update() { }
}
