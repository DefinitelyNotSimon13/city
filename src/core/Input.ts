export class Input {
    keys = new Set<string>();
    constructor() {
        window.addEventListener('keydown', e => this.keys.add(e.key.toLowerCase()));
        window.addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
    }
    isDown(k: string) { return this.keys.has(k.toLowerCase()); }
}
