import { App } from "../core/App";
import * as THREE from 'three';
import { CameraSystem } from "../systems/CameraSystem";
import { LightSystem } from "../systems/LightSystem";
import { SkySystem } from "../systems/SkySystem";
import { TerrainSystem } from "../systems/TerrainSystem";
import { RoadSystem } from "../systems/RoadSystem";
import { AnnotationSystem } from "../systems/AnnotationSystem";

export class CityScene {
    private systems: { update(dt: number, t: number): void; onResize?(): void; dispose?(): void }[] = [];
    private root = new THREE.Group();

    private app: App;
    private scene: THREE.Scene;
    private camera: THREE.PerspectiveCamera

    constructor(app: App, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
        this.app = app;
        this.scene = scene;
        this.camera = camera;
    }

    async init() {
        // this.scene.fog = new THREE.FogExp2(0xb0d12, 0.008);
        // this.scene.add(this.root);

        const lightSys = new LightSystem(this.app);
        const skySys = new SkySystem(this.app);
        const terrainSys = new TerrainSystem(this.app);
        const cameraSys = new CameraSystem(this.app, this.camera, terrainSys.sampleHeight);
        const roadSys = new RoadSystem(this.app, terrainSys.sampleHeight);
        const noteSys = new AnnotationSystem(this.app, this.camera);

        terrainSys.init()
        await roadSys.init()
        await noteSys.init()

        this.systems.push(cameraSys, lightSys, skySys, terrainSys, roadSys, noteSys);

        this.app.debug.attachSceneHelpers(this.camera);



        const house = this.app.resources.getModel("house")!;
        for (let i = -5; i < 5; i++) {
            for (let j = -5; j < 5; j++) {
                const houseScene = house.scene.clone();

                const housePosition = new THREE.Vector3(i * 13, 0, j * 13);
                housePosition.y = terrainSys.sampleHeight(housePosition.x, housePosition.z)
                houseScene.position.x = housePosition.x;
                houseScene.position.y = housePosition.y;
                houseScene.position.z = housePosition.z;
                this.app.scene.add(houseScene);
            }

        }
    }

    update(dt: number, t: number) {
        for (const s of this.systems) s.update(dt, t);
    }

    onResize() { for (const s of this.systems) s.onResize?.(); }
    dispose() { for (const s of this.systems) s.dispose?.(); }

}
