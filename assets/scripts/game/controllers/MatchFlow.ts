import { TransitionTable } from '../../core/state/TransitionTable';

export enum MatchPhase {
    Idle,
    Animating,
    Ended
}

/**
 * Поток матча в контроллере: идёт ли анимация хода и отдан ли финал сцене.
 * Таблица переходов держит правило «ввод — только между ходами, финал — один раз».
 */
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

    /** Ввод принимается только между ходами. */
    public get CanAcceptInput(): boolean {
        return this.Phase === MatchPhase.Idle;
    }

    public TryBeginTurn(): boolean {
        return this._table.TryMove(MatchPhase.Animating);
    }

    public TryEndTurn(): boolean {
        return this._table.TryMove(MatchPhase.Idle);
    }

    /** `true` ровно один раз: финал отдаётся сцене, пока ход не идёт, и больше не повторяется. */
    public TryEnd(): boolean {
        return this._table.TryMove(MatchPhase.Ended);
    }

    /** Новый матч того же контроллера: сброс в начало. */
    public Reset(): void {
        this._table.Reset(MatchPhase.Idle);
    }
}
