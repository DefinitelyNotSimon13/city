import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';

type Manifest = {
    models: Record<string, string>;
    textures: Record<string, string>;
    data: Record<string, string>;
}

export class ResourceManager {
    private lm = new THREE.LoadingManager();
    private tex = new THREE.TextureLoader(this.lm);
    private gltf = new GLTFLoader(this.lm);
    private manifest: Manifest = {
        models: {},
        textures: {},
        data: {},
    };
    //TODO: 
    private models = new Map<string, GLTF>();
    private textures = new Map<string, THREE.Texture>();
    private blobs = new Map<string, ArrayBuffer>();

    async loadManifest(url: string) {
        this.manifest = await (await fetch(url)).json();
        const preload: Promise<GLTF | THREE.Texture | ArrayBuffer>[] = [];
        for (const [k, p] of Object.entries(this.manifest.models)) preload.push(this.loadModel(k, p));
        for (const [k, p] of Object.entries(this.manifest.textures)) preload.push(this.loadTexture(k, p));
        for (const [k, p] of Object.entries(this.manifest.data)) preload.push(this.loadBinary(k, p));
        await Promise.all(preload);
    }

    async loadModel(key: string, path?: string) {
        const url = path ?? this.manifest.models.key;
        if (!url) throw new Error(`Model key not in manifest: ${key}`);
        const gltf = await this.gltf.loadAsync(url);
        this.models.set(key, gltf);
        return gltf;
    }

    async loadTexture(key: string, path?: string) {
        const url = path ?? this.manifest.textures.key;
        if (!url) throw new Error(`Texture key not in manifest: ${key}`);
        const t = await this.tex.loadAsync(url);
        t.minFilter = THREE.LinearFilter;
        t.magFilter = THREE.LinearFilter;
        this.textures.set(key, t);
        return t;
    }

    async loadBinary(key: string, path?: string) {
        const url = path ?? this.manifest.data.key;
        if (!url) throw new Error(`Binary key not in manifest: ${key}`);
        const buf = await (await fetch(url)).arrayBuffer();
        this.blobs.set(key, buf);
        return buf;
    }

    getModel(key: string): GLTF | undefined { return this.models.get(key); }
    getTexture(key: string): THREE.Texture | undefined { return this.textures.get(key); }
    getBinary(key: string): ArrayBuffer | undefined { return this.blobs.get(key); }

}

