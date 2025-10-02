import Stats from 'stats.js';
import * as THREE from 'three';
import { App } from './App';

export class Debug {
    private app: App;
    private stats = new Stats();
    private grid?: THREE.GridHelper;
    private axes?: THREE.AxesHelper;
    private camHelper?: THREE.CameraHelper;

    constructor(app: App) {
        this.app = app;
        this.stats.showPanel(0);
        document.getElementById('ui-root')?.appendChild(this.stats.dom);
    }

    attachSceneHelpers(camera: THREE.PerspectiveCamera) {
        this.grid = new THREE.GridHelper(200, 200);
        this.axes = new THREE.AxesHelper(5);
        this.camHelper = new THREE.CameraHelper(camera);
        this.app.scene.add(this.grid, this.axes, this.camHelper);
    }

    toggleHelpers(visible: boolean) {
        if (this.grid) this.grid.visible = visible;
        if (this.axes) this.axes.visible = visible;
        if (this.camHelper) this.camHelper.visible = visible;
    }

    update() {
        this.stats.update();
    }
}
