import { App } from "../core/App";
import * as THREE from "three";

/** Height-at-(x,z) in world space. */
export type SampleHeightFn = (x: number, z: number) => number;

export type Size = { width: number; height: number };
type ImageSource = HTMLImageElement | HTMLCanvasElement | ImageBitmap;

export interface TerrainOptions {
    worldSize: THREE.Vector2Like; // X by Z; plane is centered at origin
    segments: number;             // grid resolution
    displacementScale: number;    // meters
    flipV: boolean;               // flip V if your PNG is top->bottom
}

const DEFAULT_TERRAIN_OPTIONS: TerrainOptions = {
    worldSize: new THREE.Vector2(128, 128),
    segments: 128,
    displacementScale: 15,
    flipV: true,
};

export class TerrainSystem {
    public mesh!: THREE.Mesh;
    public readonly sampleHeight: SampleHeightFn;

    private readonly app: App;
    private readonly opts: TerrainOptions;

    private heightTex!: THREE.Texture;
    private heights!: Float32Array; // normalized 0..1 from PNG
    private texSize!: Size;

    constructor(app: App, options?: Partial<TerrainOptions>) {
        this.app = app;
        this.opts = { ...DEFAULT_TERRAIN_OPTIONS, ...options };
        this.sampleHeight = (x, z) => this._sampleHeight(x, z);
    }

    async init(): Promise<void> {
        const albedo = this.app.resources.getTexture("terrain_albedo")!;
        const normal = this.app.resources.getTexture("terrain_normal")!;
        this.heightTex = this.app.resources.getTexture("terrain_height")!;

        // Ensure height is treated as linear data (not sRGB)
        this.heightTex.colorSpace = THREE.NoColorSpace;
        this.heightTex.needsUpdate = true;

        // Decode PNG grayscale → Float32Array (0..1)
        const { data, size } = await decodePngHeightmapToFloat01(this.heightTex);
        this.heights = data;
        this.texSize = size;

        // Build plane & displace vertices on CPU so visuals == physics == sampling
        const geo = new THREE.PlaneGeometry(
            this.opts.worldSize.x,
            this.opts.worldSize.y,
            this.opts.segments,
            this.opts.segments
        );
        geo.rotateX(-Math.PI / 2);

        const pos = geo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
            const vx = pos.getX(i);
            const vz = pos.getZ(i);
            pos.setY(i, this._sampleHeight(vx, vz));
        }
        pos.needsUpdate = true;
        geo.computeVertexNormals();

        const mat = new THREE.MeshStandardMaterial({
            map: albedo,
            normalMap: normal,
        });

        this.mesh = new THREE.Mesh(geo, mat);
        this.mesh.receiveShadow = true;
        this.mesh.castShadow = false;

        this.app.scene.add(this.mesh);
    }

    /** If the PNG changes and you re-run decoding, call this to refresh the mesh. */
    public rebuildGeometryHeights(): void {
        if (!this.mesh) return;
        const geo = this.mesh.geometry as THREE.BufferGeometry;
        const pos = geo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
            const vx = pos.getX(i);
            const vz = pos.getZ(i);
            pos.setY(i, this._sampleHeight(vx, vz));
        }
        pos.needsUpdate = true;
        geo.computeVertexNormals();
        geo.computeBoundingBox();
        geo.computeBoundingSphere();
    }

    update(): void {
        // no-op
    }

    // ----------------- internals -----------------

    private _sampleHeight(x: number, z: number): number {
        const { u, v } = worldXZToUV(x, z, this.opts.worldSize);
        const vAdj = this.opts.flipV ? 1 - v : v;
        const h01 = bilinearSample(this.heights, this.texSize.width, this.texSize.height, clamp01(u), clamp01(vAdj));
        return h01 * this.opts.displacementScale;
    }
}

/* -------------------- helpers (simple & typed) -------------------- */

function clamp01(x: number): number {
    return x < 0 ? 0 : x > 1 ? 1 : x;
}

function worldXZToUV(
    x: number,
    z: number,
    worldSize: THREE.Vector2Like
): { u: number; v: number } {
    return { u: (x / worldSize.x) + 0.5, v: (z / worldSize.y) + 0.5 };
}

function bilinearSample(
    field: Float32Array,
    w: number,
    h: number,
    u: number,
    v: number
): number {
    const fx = u * (w - 1);
    const fy = v * (h - 1);

    const x0 = Math.floor(fx), x1 = Math.min(x0 + 1, w - 1);
    const y0 = Math.floor(fy), y1 = Math.min(y0 + 1, h - 1);

    const tx = fx - x0;
    const ty = fy - y0;

    const i00 = y0 * w + x0;
    const i10 = y0 * w + x1;
    const i01 = y1 * w + x0;
    const i11 = y1 * w + x1;

    const a = field[i00] * (1 - tx) + field[i10] * tx;
    const b = field[i01] * (1 - tx) + field[i11] * tx;

    return a * (1 - ty) + b * ty;
}

/** Decode a grayscale PNG texture to a 0..1 Float32Array using a canvas. */
async function decodePngHeightmapToFloat01(
    tex: THREE.Texture
): Promise<{ data: Float32Array; size: Size }> {
    const src = asImageSource(tex.image);
    if (!src) {
        throw new Error("Height texture image must be an Image/Canvas/ImageBitmap.");
    }

    const img = await ensureImageLoaded(src);
    const width = ("width" in img ? (img as any).width : (img as ImageBitmap).width) as number;
    const height = ("height" in img ? (img as any).height : (img as ImageBitmap).height) as number;

    // Use OffscreenCanvas if available
    let canvas: OffscreenCanvas | HTMLCanvasElement;
    if (typeof OffscreenCanvas !== "undefined") {
        canvas = new OffscreenCanvas(width, height);
    } else {
        canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
    }

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("2D context unavailable for heightmap decoding.");

    ctx.drawImage(img as any, 0, 0);
    const rgba = ctx.getImageData(0, 0, width, height).data; // Uint8ClampedArray

    const out = new Float32Array(width * height);
    // Grayscale PNG: R=G=B, so read red channel only
    for (let i = 0, p = 0; i < out.length; i++, p += 4) {
        out[i] = rgba[p] / 255; // normalize 0..1
    }
    return { data: out, size: { width, height } };
}

function asImageSource(image: unknown): ImageSource | null {
    if (image instanceof HTMLImageElement) return image;
    if (image instanceof HTMLCanvasElement) return image;
    if (typeof ImageBitmap !== "undefined" && image instanceof ImageBitmap) return image;
    return null;
}

async function ensureImageLoaded(img: ImageSource): Promise<ImageSource> {
    if (img instanceof HTMLImageElement && img.naturalWidth === 0) {
        await new Promise<void>((resolve) => { img.onload = () => resolve(); });
    }
    return img;
}
