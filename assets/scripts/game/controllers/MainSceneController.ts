import { GameContext } from '../../core/GameContext';
import { GameMode } from '../../core/GameMode';
import { GameResult, GameState } from '../../core/GameResult';
import { GameSession } from '../../core/GameSession';
import { DialogsController } from '../dialogs/DialogsController';
import { GameModeOptions } from '../dialogs/GameModeOptions';
import { GameController } from '../GameController';
import { IBoardView } from '../IBoardView';
import { IBoostersView } from '../IBoostersView';
import { IHudView } from '../IHudView';
import { Root } from '../Root';
import { IMatchScheduler, MatchTicker } from './MatchTicker';

export class MainSceneController {
    private _context: GameContext;
    private _dialogs: DialogsController;
    private _boardView: IBoardView;
    private _hudView: IHudView;
    private _boostersView: IBoostersView;
    private _gameController: GameController = null;
    private _pauseHandler: (paused: boolean) => void = null;
    private _ticker: MatchTicker;
    private _nextLevel: number = 1;
    private _nextFieldVariant: number = 0;

    public static Create(
        boardView: IBoardView,
        hudView: IHudView,
        scheduler: IMatchScheduler,
        boostersView: IBoostersView
    ): MainSceneController {
        return new MainSceneController(
            Root.Instance.Context,
            new DialogsController(Root.Instance.ResolveDialogManager(), () => Root.Instance.Context.Session),
            boardView, hudView, scheduler, boostersView
        );
    }

    constructor(
        context: GameContext,
        dialogs: DialogsController,
        boardView: IBoardView,
        hudView: IHudView,
        scheduler: IMatchScheduler,
        boostersView: IBoostersView
    ) {
        this._context = context;
        this._dialogs = dialogs;
        this._boardView = boardView;
        this._hudView = hudView;
        this._boostersView = boostersView;
        this._ticker = new MatchTicker(
            scheduler,
            () => this.session ? this.session.Timer : null,
            (remainingSeconds: number, limitSeconds: number) => this._hudView.SetTime(remainingSeconds, limitSeconds),
            () => this.expireMatch()
        );
    }

    public Start(): void {
        this.bindPause();
        this.showMainMenu();
    }

    public OpenPauseDialog(): boolean {
        const session = this.session;
        if (!session || session.State !== GameState.Playing) {
            return false;
        }
        return this._dialogs.OpenPauseDialog(
            () => this.resumeMatch(),
            () => this.returnToMainMenu()
        );
    }

    public ResumeTimer(): void {
        this.startTicker();
    }

    public SuspendTimer(): void {
        this._ticker.Stop();
    }

    public Dispose(): void {
        this._ticker.Stop();
        this.clearPause();
    }

    public LoadField(fieldVariant: number): void {
        const session = this.session;
        if (!session) {
            return;
        }
        const next = session.LoadField(fieldVariant);
        this.startNewMatch(() => this._context.ReplaceSession(next));
    }

    private get session(): GameSession {
        return this._context.Session;
    }

    private showMainMenu(): void {
        if (this._dialogs.OpenMainMenuDialog((mode) => this.selectMode(mode))) {
            return;
        }
        // Нет префаба меню (например, старая сборка) — не блокируем игру.
        this.selectMode(GameMode.Blast);
    }

    private selectMode(mode: GameMode): void {
        if (!GameModeOptions.IsAvailable(mode)) {
            return;
        }
        this._context.CreateSession(mode, this._nextLevel, this._nextFieldVariant);
        this.bindGame();
        if (!this._dialogs.OpenStartDialog(mode, () => this.startMatch(), () => this.returnToMainMenu())) {
            this.startMatch();
        }
    }

    private returnToMainMenu(): void {
        this._ticker.Stop();
        const session = this.session;
        if (session) {
            const info = session.ProgressAfter(session.Result);
            this._nextLevel = info.Level;
            this._nextFieldVariant = info.FieldVariant;
        }
        this._gameController = null;
        this._context.ClearSession();
        this.showMainMenu();
    }

    private resumeMatch(): void {
        const session = this.session;
        if (!session || session.State !== GameState.Playing) {
            return;
        }
        session.Resume();
        this._ticker.Refresh();
    }

    private bindGame(): void {
        const session = this.session;
        if (!session) {
            return;
        }

        this._boardView.Init(session.Board, session.Config.animation);
        this._hudView.Bind(session);
        this._boostersView.Bind(session.Boosters, session.Rules);

        const gameController = new GameController(session, this._boardView, this._boostersView);
        this._gameController = gameController;
        this._gameController.OnFinished = (result: GameResult) => {
            this._ticker.Stop();
            this.showEndDialog(result);
        };
        this._boardView.SetClickHandler((cell) => gameController.OnCellClick(cell));
        this._boostersView.SetClickHandler((type) => gameController.OnBoosterClick(type));
    }

    private startMatch(): void {
        if (!this._gameController) {
            return;
        }
        this._gameController.Start();
        this.startTicker();
    }

    private startNewMatch(transition: () => void): void {
        transition();
        this.bindGame();
        this.startMatch();
    }

    private startTicker(): void {
        const session = this.session;
        if (!session || session.State !== GameState.Playing) {
            return;
        }
        this._ticker.Start();
    }

    private expireMatch(): void {
        if (this._gameController) {
            this._gameController.ExpireTimer();
        }
    }

    private bindPause(): void {
        this._pauseHandler = (paused) => {
            const session = this.session;
            if (!session) {
                return;
            }
            if (paused) {
                session.Pause();
            } else {
                session.Resume();
            }
            this._ticker.Refresh();
        };
        this._dialogs.SetPauseHandler(this._pauseHandler);
    }

    private clearPause(): void {
        if (!this._pauseHandler) {
            return;
        }
        this._dialogs.ClearPauseHandler(this._pauseHandler);
        this._pauseHandler = null;
    }

    private showEndDialog(result: GameResult): void {
        const session = this.session;
        if (!session) {
            return;
        }
        this._dialogs.OpenEndDialog({
            Result: result,
            Score: session.Score.Get(),
            Target: session.TargetScore,
            MovesLeft: session.Moves.Left,
            MovesLimit: session.Moves.Limit,
            TimeLeft: session.Timer.Remaining,
            TimeLimit: session.Timer.Limit
        }, () => this.restart(result), () => this.returnToMainMenu());
    }

    private restart(result: GameResult): void {
        const session = this.session;
        if (!session) {
            return;
        }
        const next = result === GameResult.Win ? session.NextLevel() : session.RestartLevel();
        this.startNewMatch(() => this._context.ReplaceSession(next));
    }
}
