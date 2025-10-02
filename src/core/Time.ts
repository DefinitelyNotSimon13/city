export class Time {
    elapsed = 0;
    dt = 0;
    private last = performance.now();
    tick() {
        const now = performance.now();
        this.dt = Math.min((now - this.last) / 1000, 1 / 20);
        this.elapsed += this.dt;
        this.last = now;
    }
}
