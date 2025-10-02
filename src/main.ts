import './style.css'

import { App } from './core/App'
import { ControlPanel } from './ui/ControlPanel'

const canvas = document.getElementById('canvas');
if (!canvas || !(canvas instanceof HTMLCanvasElement)) {
  throw Error("failed to retrieve canvas");
}

const uiRoot = document.getElementById('ui-root');
if (!uiRoot) {
  throw Error("failed to retrieve ui-root");
}

const app = new App(canvas);
(globalThis as any).renderer = app.renderer;

app.init().then(() => {
  const panel = new ControlPanel(app, {
    onToggleCamera: () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'keyC' })),
    onDayNight: (v) => (window as any).__toggleDayNight?.(v),
    onDebug: (v) => app.debug.toggleHelpers(v),
  })

  const div = document.createElement('div');
  panel.mount(div);
  uiRoot.appendChild(div);
})
