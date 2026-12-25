import { GameSession } from '../../core/GameSession';
import { IMovesHandler } from '../../core/MovesCounter';
import { IScoreHandler } from '../../core/ScoreCounter';
import { IHudView } from '../IHudView';

// См. docs/architecture/game/hud.md#hud-controller
export class HudController implements IScoreHandler, IMovesHandler {
    private _view: IHudView;
    private _session: GameSession;

    constructor(view: IHudView, session: GameSession) {
        this._view = view;
        this._session = session;

        session.Score.AddHandler(this);
        session.Moves.AddHandler(this);

        this.sync();
    }

    public Dispose(): void {
        this._session.Score.RemoveHandler(this);
        this._session.Moves.RemoveHandler(this);
    }

    public OnScoreChanged(score: number, gain: number): void {
        this._view.SetScore(score);
        if (gain > 0) {
            this._view.ShowScoreGain(gain);
        }
    }

    public OnMovesChanged(left: number, limit: number): void {
        this._view.SetMoves(left, limit > 0);
    }

    public RefreshTime(): void {
        const timer = this._session.Timer;
        this._view.SetTime(timer.Remaining, timer.Limit, timer.IsEnabled);
    }

    private sync(): void {
        const session = this._session;

        this._view.SetTarget(session.TargetScore);
        this._view.SetScore(session.Score.Get());
        this._view.SetMoves(session.Moves.Left, session.Moves.Limit > 0);
        this.RefreshTime();
    }
}
