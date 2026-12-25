import { ActionEpoch } from '../../core/state/ActionEpoch';

// См. docs/architecture/game/board.md#BoardActivity
export enum BoardActivity {
    Idle,
    Building,
    Playing,
    Invalid
}

// См. docs/architecture/game/board.md#board-activity-machine
export class BoardActivityMachine {
    private _activity: BoardActivity = BoardActivity.Idle;
    private readonly _epoch: ActionEpoch;

    constructor(epoch: ActionEpoch = new ActionEpoch()) {
        this._epoch = epoch;
    }

    public get Activity(): BoardActivity {
        return this._activity;
    }

    public get IsBusy(): boolean {
        return this._activity !== BoardActivity.Idle;
    }

    public Enter(activity: BoardActivity): number {
        this._activity = activity;
        return this.Renew();
    }

    public Renew(): number {
        return this._epoch.NextEpoch();
    }

    public IsCurrent(token: number): boolean {
        return this._epoch.IsCurrent(token);
    }

    public Reset(): void {
        this._activity = BoardActivity.Idle;
        this.Renew();
    }

    public TryExit(activity: BoardActivity): boolean {
        if (this._activity !== activity) {
            return false;
        }
        this.Reset();
        return true;
    }
}
