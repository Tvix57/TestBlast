// См. docs/architecture/core/session/lifecycle.md#transition-table
export class TransitionTable<T> {
    private _current: T;
    private readonly _allowed: Map<T, T[]>;

    constructor(initial: T, allowed: Map<T, T[]>) {
        this._current = initial;
        this._allowed = allowed;
    }

    public get Current(): T {
        return this._current;
    }

    public TryMove(target: T): boolean {
        const allowed = this._allowed.get(this._current);
        if (!allowed || allowed.indexOf(target) < 0) {
            return false;
        }
        this._current = target;
        return true;
    }

    public Reset(state: T): void {
        this._current = state;
    }
}
