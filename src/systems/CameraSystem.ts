import { App } from "../core/App";
import * as THREE from "three";
import type { SampleHeightFn } from "./TerrainSystem";

type Mode = "drone" | "person";

export class CameraSystem {
    mode: Mode = "drone";
    private readonly app: App;
    private readonly cam: THREE.PerspectiveCamera;
    private readonly sampleHeight: SampleHeightFn;

    private readonly personHeight = 1.7;
    private readonly mouseSensitivity = 0.002; // radians per pixel
    private readonly pitchLimit = THREE.MathUtils.degToRad(89);
    private isPointerLocked = false;
    private rmbHeld = false;

    // Euler angles for view (rotation order YXZ: yaw around Y, then pitch around X)
    private yaw = 0;   // left-right (around Y)
    private pitch = 0; // up-down (around X)

    constructor(app: App, cam: THREE.PerspectiveCamera, sampleHeight: SampleHeightFn) {
        this.app = app;
        this.cam = cam;
        this.sampleHeight = sampleHeight;

        // Initialize yaw/pitch from current camera
        this.cam.rotation.order = "YXZ";
        this.yaw = this.cam.rotation.y;
        this.pitch = this.cam.rotation.x;

        this.bindInput();
    }

    /** Toggle between drone and person; snap to ground in person. */
    toggle() {
        this.mode = this.mode === "drone" ? "person" : "drone";
        if (this.mode === "person") this.snapToGround();
    }

    /** Update per-frame. */
    update(dt: number) {
        const input = this.app.input;
        const speed = this.mode === "drone" ? 20 : 4;

        // Build movement direction from keys
        const dir = new THREE.Vector3(
            (input.isDown("d") ? 1 : 0) - (input.isDown("a") ? 1 : 0),
            this.mode === "drone" ? ((input.isDown(" ") ? 1 : 0) - (input.isDown("shift") ? 1 : 0)) : 0,
            (input.isDown("w") ? 1 : 0) - (input.isDown("s") ? 1 : 0)
        );
        if (dir.lengthSq() > 0) dir.normalize();

        // Camera basis from yaw/pitch
        this.applyYawPitchToCamera();

        // Build forward/right depending on mode
        const forward = new THREE.Vector3();
        this.cam.getWorldDirection(forward);

        const worldUp = new THREE.Vector3(0, 1, 0);
        let right: THREE.Vector3;
        let up: THREE.Vector3;

        if (this.mode === "person") {
            // Flatten movement to ground
            forward.y = 0;
            if (forward.lengthSq() === 0) forward.set(0, 0, -1);
            forward.normalize();
            right = new THREE.Vector3().crossVectors(worldUp, forward).normalize();
            up = worldUp;
        } else {
            // Drone flies freely
            forward.normalize();
            right = new THREE.Vector3().crossVectors(this.cam.up, forward).normalize();
            up = this.cam.up.clone().normalize();
        }

        // Integrate movement
        const move = new THREE.Vector3()
            .addScaledVector(right, -dir.x * speed * dt)
            .addScaledVector(forward, dir.z * speed * dt)
            .addScaledVector(up, dir.y * speed * dt);

        this.cam.position.add(move);

        // Keep on ground in person mode
        if (this.mode === "person") {
            const x = this.cam.position.x;
            const z = this.cam.position.z;
            this.cam.position.y = this.sampleHeight(x, z) + this.personHeight;
        }
    }

    /** Apply current yaw/pitch to the camera transform. */
    private applyYawPitchToCamera() {
        // Clamp pitch to avoid flipping
        this.pitch = THREE.MathUtils.clamp(this.pitch, -this.pitchLimit, this.pitchLimit);
        this.cam.rotation.order = "YXZ";
        this.cam.rotation.y = this.yaw;
        this.cam.rotation.x = this.pitch;
    }

    /** Snap camera to terrain + person height at current XZ. */
    private snapToGround() {
        const x = this.cam.position.x;
        const z = this.cam.position.z;
        this.cam.position.y = this.sampleHeight(x, z) + this.personHeight;
    }

    // ---------------- Mouse / Pointer Lock ----------------

    private bindInput() {
        // Keyboard
        window.addEventListener("keydown", (e) => {
            switch (e.code) {
                case "KeyC":
                    this.toggle();
                    break;
                case "KeyL":
                    this.togglePointerLock();
                    break;
            }
        });

        // Pointer lock via right mouse button hold (RMB)
        window.addEventListener("mousedown", (e) => {
            if (e.button === 2) { // RMB
                this.rmbHeld = true;
                this.requestPointerLock();
            }
        });
        window.addEventListener("mouseup", (e) => {
            if (e.button === 2) this.rmbHeld = false;
            // Optional: auto-exit when RMB released
            // if (!this.rmbHeld) this.exitPointerLock();
        });

        // Mouse move → update yaw/pitch when locked
        window.addEventListener("mousemove", (e) => {
            if (!this.isPointerLocked) return;
            const dx = e.movementX || 0;
            const dy = e.movementY || 0;
            this.yaw -= dx * this.mouseSensitivity;    // mouse right → look right (negative to feel FPS-like)
            this.pitch -= dy * this.mouseSensitivity;  // mouse up → look up
        });

        // Pointer lock state changes
        document.addEventListener("pointerlockchange", () => {
            this.isPointerLocked = (document.pointerLockElement === this.lockElement());
        });

        // Prevent context menu on RMB if desired (optional)
        // window.addEventListener("contextmenu", (e) => e.preventDefault());
    }

    private lockElement(): HTMLElement {
        // Use the renderer’s canvas if available; fallback to document.body
        // @ts-expect-error accessing known field on your App
        const canvas: HTMLCanvasElement | undefined = this.app.renderer?.domElement;
        return canvas ?? document.body;
    }

    private requestPointerLock() {
        const el = this.lockElement();
        if (document.pointerLockElement !== el) el.requestPointerLock();
    }

    private exitPointerLock() {
        if (document.pointerLockElement) document.exitPointerLock();
    }

    /** Manual toggle via key (L). */
    private togglePointerLock() {
        if (this.isPointerLocked) this.exitPointerLock();
        else this.requestPointerLock();
    }
}
