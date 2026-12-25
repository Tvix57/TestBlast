import { TransitionTable } from '../../core/state/TransitionTable';

// См. docs/architecture/game/composition.md#MatchPhase
export enum MatchPhase {
    Idle,
    Animating,
    Ended
}

// См. docs/architecture/game/composition.md#match-flow
export class MatchFlow {
    private readonly _table: TransitionTable<MatchPhase>;

    constructor() {
        this._table = new TransitionTable<MatchPhase>(MatchPhase.Idle, new Map<MatchPhase, MatchPhase[]>([
            [MatchPhase.Idle, [MatchPhase.Animating, MatchPhase.Ended]],
            [MatchPhase.Animating, [MatchPhase.Idle]],
            [MatchPhase.Ended, []]
        ]));
    }

    public get Phase(): MatchPhase {
        return this._table.Current;
    }

    public get CanAcceptInput(): boolean {
        return this.Phase === MatchPhase.Idle;
    }

    public TryBeginTurn(): boolean {
        return this._table.TryMove(MatchPhase.Animating);
    }

    public TryEndTurn(): boolean {
        return this._table.TryMove(MatchPhase.Idle);
    }

    public TryEnd(): boolean {
        return this._table.TryMove(MatchPhase.Ended);
    }

    public Reset(): void {
        this._table.Reset(MatchPhase.Idle);
    }
}
