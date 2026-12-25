// См. docs/architecture/game/tile-and-ui.md#ISwipeVector
export interface ISwipeVector {
    dx: number;
    dy: number;
}

// См. docs/architecture/game/tile-and-ui.md#tile-swipe
export class TileSwipe {
    public static readonly THRESHOLD: number = 24;

    private _startX: number = 0;
    private _startY: number = 0;
    private _started: boolean = false;

    public Begin(x: number, y: number): void {
        this._startX = x;
        this._startY = y;
        this._started = true;
    }

    public Finish(x: number, y: number): ISwipeVector | null {
        if (!this._started) {
            return null;
        }
        this.Reset();
        const dx = x - this._startX;
        const dy = y - this._startY;
        if (Math.abs(dx) < TileSwipe.THRESHOLD && Math.abs(dy) < TileSwipe.THRESHOLD) {
            return null;
        }
        return Math.abs(dx) >= Math.abs(dy)
            ? { dx: dx > 0 ? 1 : -1, dy: 0 }
            : { dx: 0, dy: dy > 0 ? 1 : -1 };
    }

    public Reset(): void {
        this._started = false;
    }

    public get Started(): boolean {
        return this._started;
    }
}
