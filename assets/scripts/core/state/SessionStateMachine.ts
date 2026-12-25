import { GameState } from '../GameResult';
import { TransitionTable } from './TransitionTable';

// См. docs/architecture/core/session/lifecycle.md#SessionPhase
export enum SessionPhase {
    Waiting,
    Playing,
    Paused,
    Finished
}

// См. docs/architecture/core/session/lifecycle.md#session-state-machine
export class SessionStateMachine {
    private readonly _table: TransitionTable<SessionPhase>;

    constructor() {
        this._table = new TransitionTable<SessionPhase>(SessionPhase.Waiting, new Map<SessionPhase, SessionPhase[]>([
            [SessionPhase.Waiting, [SessionPhase.Playing]],
            [SessionPhase.Playing, [SessionPhase.Paused, SessionPhase.Finished]],
            [SessionPhase.Paused, [SessionPhase.Playing, SessionPhase.Finished]],
            [SessionPhase.Finished, []]
        ]));
    }

    public get Phase(): SessionPhase {
        return this._table.Current;
    }

    public get CanAcceptInput(): boolean {
        return this.Phase === SessionPhase.Playing;
    }

    public get IsFinished(): boolean {
        return this.Phase === SessionPhase.Finished;
    }

    public get State(): GameState {
        if (this.Phase === SessionPhase.Finished) {
            return GameState.Finished;
        }
        if (this.Phase === SessionPhase.Waiting) {
            return GameState.Waiting;
        }
        return GameState.Playing;
    }

    public TryStart(): boolean {
        this._table.Reset(SessionPhase.Waiting);
        return this._table.TryMove(SessionPhase.Playing);
    }

    public TryPause(): boolean {
        return this._table.TryMove(SessionPhase.Paused);
    }

    public TryResume(): boolean {
        return this.Phase === SessionPhase.Paused && this._table.TryMove(SessionPhase.Playing);
    }

    public TryFinish(): boolean {
        return this._table.TryMove(SessionPhase.Finished);
    }
}
