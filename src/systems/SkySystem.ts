import { App } from "../core/App";
import * as THREE from 'three';

export class SkySystem {
    private app: App;

    constructor(app: App) {
        this.app = app;
    }

    update() {
        const t = this.app.time.elapsed;
        const k = (Math.sin(t * 0.05) + 1) * 0.5;
        const c = new THREE.Color().setHSL(0.58, 0.4, 0.08 + 0.1 * k);
        this.app.scene.background = c;
    }
}
