import { App } from "../core/App";
import * as THREE from 'three';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

type Hotspot = { id: string; title: string; text: string; position: [number, number, number]; };

export class AnnotationSystem {
    private renderer = new CSS2DRenderer();
    private ray = new THREE.Raycaster(); //TODO: ???
    private mouse = new THREE.Vector2(); //TODO ???
    private objects: CSS2DObject[] = [];
    private hotspots: Hotspot[] = [];

    private app: App;
    private camera: THREE.PerspectiveCamera;

    constructor(app: App, camera: THREE.PerspectiveCamera) {
        this.app = app;
        this.camera = camera;

        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.domElement.style.position = 'fixed';
        this.renderer.domElement.style.top = '0';
        document.body.appendChild(this.renderer.domElement);

        window.addEventListener('resize', () => {
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    async init() {
        //TODO: Use resource system
        this.hotspots = await (await fetch('/src/assets/data/hotspots.json')).json();

        for (const h of this.hotspots) {
            const el = document.createElement('div');
            el.className = 'badge';
            el.textContent = h.title;
            const obj = new CSS2DObject(el);
            obj.position.set(...h.position);
            this.app.scene.add(obj);
            this.objects.push(obj);

            el.onclick = () => alert(`${h.title}\n\n${h.text}`);
        }
    }

    update() {
        this.renderer.render(this.app.scene, this.camera);
    }

    dispose() {
        this.renderer.domElement.remove();
    }
}
