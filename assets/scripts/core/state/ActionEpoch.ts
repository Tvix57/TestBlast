// См. docs/architecture/game/board.md#action-epoch
export class ActionEpoch {
    private _value: number = 0;

    public get Current(): number {
        return this._value;
    }

    public NextEpoch(): number {
        this._value++;
        return this._value;
    }

    public IsCurrent(token: number): boolean {
        return token === this._value;
    }
}
