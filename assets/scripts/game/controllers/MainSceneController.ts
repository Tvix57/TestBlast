import { GameContext } from '../../core/GameContext';
import { GameMode } from '../../core/GameMode';
import { GameResult, GameState } from '../../core/GameResult';
import { GameSession } from '../../core/GameSession';
import { MatchKind } from '../../core/MatchParts';
import { CcLogger } from '../CcLogger';
import { DialogsController } from '../dialogs/DialogsController';
import { GameModeOptions } from '../dialogs/GameModeOptions';
import { IPauseChangedHandler } from '../dialogs/IPauseChangedHandler';
import { IMatchEndHandler } from '../events/MatchEvents';
import { GameController } from '../GameController';
import { IBoardView } from '../IBoardView';
import { IBoostersView } from '../IBoostersView';
import { IHudView } from '../IHudView';
import { ILogger } from '../ILogger';
import { Root } from '../Root';
import { IMatchScheduler, ITickerHandler, MatchTicker } from './MatchTicker';

// См. docs/architecture/game/composition.md#main-scene-controller
export class MainSceneController implements ITickerHandler, IMatchEndHandler, IPauseChangedHandler {
    private _context: GameContext;
    private _dialogs: DialogsController;
    private _boardView: IBoardView;
    private _hudView: IHudView;
    private _boostersView: IBoostersView;
    private _logger: ILogger;
    private _gameController: GameController = null;
    private _ticker: MatchTicker;
    private _nextLevel: number = 1;
    private _nextFieldVariant: number = 0;
    private _matchKind: MatchKind = MatchKind.Config;

    public static Create(
        boardView: IBoardView,
        hudView: IHudView,
        scheduler: IMatchScheduler,
        boostersView: IBoostersView
    ): MainSceneController {
        return new MainSceneController(
            Root.Instance.Context,
            new DialogsController(Root.Instance.ResolveDialogManager(), Root.Instance.Context),
            boardView, hudView, scheduler, boostersView, new CcLogger()
        );
    }

    constructor(
        context: GameContext,
        dialogs: DialogsController,
        boardView: IBoardView,
        hudView: IHudView,
        scheduler: IMatchScheduler,
        boostersView: IBoostersView,
        logger: ILogger
    ) {
        this._context = context;
        this._dialogs = dialogs;
        this._boardView = boardView;
        this._hudView = hudView;
        this._boostersView = boostersView;
        this._logger = logger;
        this._ticker = new MatchTicker(scheduler, context, this);
    }

    public Start(): void {
        this._dialogs.AddHandler(this);
        this.showMainMenu();
    }

    public OpenPauseDialog(): boolean {
        const session = this.session;
        if (!session || session.State !== GameState.Playing) {
            return false;
        }
        return this._dialogs.OpenPauseDialog({
            OnConfirm: () => this.resumeMatch(),
            OnMenu: () => this.returnToMainMenu()
        });
    }

    public ResumeTimer(): void {
        this.startTicker();
    }

    public SuspendTimer(): void {
        this._ticker.Stop();
    }

    public Dispose(): void {
        this._ticker.Stop();
        this.disposeGame();
        this._dialogs.RemoveHandler(this);
    }

    public OnTick(): void {
        this._hudView.RefreshTime();
    }

    public OnExpired(): void {
        if (this._gameController) {
            this._gameController.ExpireTimer();
        }
    }

    public OnMatchEnded(result: GameResult): void {
        this._ticker.Stop();
        this.showEndDialog(result);
    }

    public OnPauseChanged(paused: boolean): void {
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
        if (this._dialogs.OpenMainMenuDialog((mode, kind) => this.selectMode(mode, kind), this._matchKind)) {
            return;
        }
        const fallbackMode = GameModeOptions.DefaultMode();
        if (fallbackMode !== null) {
            this.selectMode(fallbackMode, this._matchKind);
        }
    }

    private selectMode(mode: GameMode, kind: MatchKind = MatchKind.Config): void {
        if (!GameModeOptions.IsAvailable(mode)) {
            return;
        }
        this._matchKind = kind;
        this._context.CreateSession(mode, this._nextLevel, this._nextFieldVariant, kind);
        this.bindGame();
        const actions = {
            OnConfirm: () => this.startMatch(),
            OnMenu: () => this.returnToMainMenu()
        };
        if (!this._dialogs.OpenStartDialog(mode, actions)) {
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
        this.disposeGame();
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

        this.disposeGame();
        this._boardView.Init(session.Board, session.Config.animation);
        this._hudView.Bind(session);
        this._boostersView.Bind(session.Boosters, session.Rules.GetBoosters());

        const gameController = new GameController(session, this._boardView, this._boostersView, this._logger);
        gameController.AddHandler(this);
        this._gameController = gameController;
    }

    private disposeGame(): void {
        if (!this._gameController) {
            return;
        }
        this._gameController.Dispose();
        this._gameController = null;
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
        this._ticker.Start(session.Config.animation.hud.tickSeconds);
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
        }, {
            OnConfirm: () => this.restart(result),
            OnMenu: () => this.returnToMainMenu()
        });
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
