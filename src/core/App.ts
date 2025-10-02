import * as THREE from 'three';
import { Renderer } from './Renderer';
import { Time } from './Time';
import { Input } from './Input';
import { Debug } from './Debug';
import { ResourceManager } from './ResourceManager';
import { CityScene } from '../scene/CityScene';

export class App {
    public readonly scene = new THREE.Scene();
    public readonly renderer: Renderer;
    public readonly time = new Time();
    public readonly input = new Input();
    public readonly debug = new Debug(this);
    public readonly resources = new ResourceManager();

    private active: CityScene | null = null;
    private camera!: THREE.PerspectiveCamera;

    constructor(canvas: HTMLCanvasElement) {
        this.renderer = new Renderer(canvas);
        this.scene.background = new THREE.Color(0x0b0d12);
    }

    async init() {
        await this.resources.loadManifest('/src/assets/manifest.json');
        this.camera = new THREE.PerspectiveCamera(60, this.renderer.aspect, 0.1, 1000);
        this.camera.position.set(20, 15, 20);

        this.active = new CityScene(this, this.scene, this.camera);
        await this.active.init();

        window.addEventListener('resize', this.onResize);
        this.renderer.setAnimationLoop(this.update);
    }

    private onResize = () => {
        this.renderer.resize();
        this.camera.aspect = this.renderer.aspect;
        this.camera.updateProjectionMatrix();
        this.active?.onResize();
    };

    private update = () => {
        this.time.tick();
        this.active?.update(this.time.dt, this.time.elapsed);
        this.renderer.render(this.scene, this.camera);
        this.debug.update();
    };

    dispose() {
        this.renderer.dispose();
        this.active?.dispose();
        window.removeEventListener('resize', this.onResize);
    }
}
