import * as THREE from 'three';

export class Renderer {
    private _r: THREE.WebGLRenderer;
    private canvas: HTMLCanvasElement;

    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;

        this._r = new THREE.WebGLRenderer({ canvas, antialias: true });
        this._r.outputColorSpace = THREE.SRGBColorSpace;
        this._r.toneMapping = THREE.ACESFilmicToneMapping;
        this._r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.resize();
    }

    get three(): THREE.WebGLRenderer { return this._r; }
    get aspect() { return this.canvas.clientWidth / this.canvas.clientHeight };

    resize() {
        const w = this.canvas.clientWidth || window.innerWidth;
        const h = this.canvas.clientHeight || window.innerHeight;
        this._r.setSize(w, h, false);
    }

    setAnimationLoop(cb: XRFrameRequestCallback | ((t?: number) => void)) {
        this._r.setAnimationLoop(cb);
    }

    render(scene: THREE.Scene, camera: THREE.PerspectiveCamera) { this._r.render(scene, camera); }
    info(): THREE.WebGLInfo { return this._r.info; }
    dispose() { this._r.dispose(); }

}
