import { App } from "../core/App";

type ControlPanelOptions = {
    onToggleCamera: () => void;
    onDayNight: (v: boolean) => void;
    onDebug: (v: boolean) => void;
};


export class ControlPanel {
    private app: App;
    private options: ControlPanelOptions;

    constructor(app: App, options: ControlPanelOptions) {
        this.app = app;
        this.options = options;
    }

    mount(el: HTMLElement) {
        el.classList.add('control-panel');
        el.innerHTML = `
          <h3>Control Panel</h3>
          <label><input type="checkbox" id="day" checked> Daylight</label>
          <label><input type="checkbox" id="dbg" checked> Debug Helpers</label>
          <div style="margin:8px 0;">
            <button id="cam">Switch Camera (C)</button>
          </div>
          <div>Renderer:
            <span class="badge" id="fps">FPS</span>
            <span class="badge" id="ms">MS</span>
            <span class="badge" id="mb">MB</span>
          </div>
        `;

        const day = el.querySelector<HTMLInputElement>('#day')!;
        const dbg = el.querySelector<HTMLInputElement>('#dbg')!;
        const cam = el.querySelector<HTMLButtonElement>('#cam')!;
        day.onchange = () => this.options.onDayNight(day.checked);
        dbg.onchange = () => this.options.onDebug(dbg.checked);
        cam.onclick = () => this.options.onToggleCamera();

        const fps = el.querySelector('#fps')!;
        const ms = el.querySelector('#ms')!;
        const mb = el.querySelector('#mb')!;
        let last = performance.now(), frames = 0;

        const loop = () => {
            frames++;
            const now = performance.now();
            const dt = now - last;
            if (dt >= 500) { // update twice per second
                fps.textContent = `FPS ${(frames * 1000 / dt).toFixed(0)}`;
                ms.textContent = `MS ${(dt / frames).toFixed(1)}`;
                const info = this.app.renderer.info();
                mb.textContent = `MB ${(info.memory.textures * 0.5 /* rough */).toFixed(1)}`;
                last = now; frames = 0;
            }
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }
}
