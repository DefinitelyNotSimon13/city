import { App } from "../core/App";
import * as THREE from 'three';

export class LightSystem {
    root = new THREE.Group();

    private app: App;

    private sun: THREE.DirectionalLight;
    private amb: THREE.AmbientLight;
    private nightSpots: THREE.SpotLight[] = [];
    private isDay = true;

    constructor(app: App) {
        this.app = app;

        this.sun = new THREE.DirectionalLight(0xfff2c5, 2);
        this.sun.position.set(50, 120, 10);
        this.amb = new THREE.AmbientLight(0x223344, 0.4);
        this.root.add(this.sun, this.amb);

        for (let i = 0; i < 8; i++) {
            const s = new THREE.SpotLight(0xffe4b5, 0);
            s.position.set((i - 4) * 8, 6, -10);
            s.target.position.set((i - 4) * 8, 0, -10);
            s.angle = Math.PI / 6;
            s.penumbra = 0.3;
            this.root.add(s, s.target);
            this.nightSpots.push(s);
        }
        this.app.scene.add(this.root);

        //TODO: EWWWWW
        (window as any).__toggleDayNight = (on: boolean) => this.setDay(on);
    }

    setDay(on: boolean) {
        this.isDay = on;
        this.sun.intensity = on ? 2 : 0.15;
        this.amb.intensity = on ? 0.4 : 0.15;
        this.nightSpots.forEach(s => (s.intensity = on ? 0 : 1.5));
    }

    update(_: number) {
        const t = this.app.time.elapsed * 0.05;
        this.sun.position.set(Math.cos(t) * 120, 90 + Math.sin(t) * 30, Math.sin(t) * 120);
    }


}
