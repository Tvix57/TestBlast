import { BoosterTargeting, BoosterType } from '../core/BoosterRules';
import { Cell, ICell } from '../core/Cell';
import { AbstractDispatcher } from '../core/Dispatcher';
import { GameSession } from '../core/GameSession';
import { GameState } from '../core/GameResult';
import { ITurnResult } from '../core/turn/TurnResult';
import { TileInteractionType } from '../core/InstructionTypes';
import { MatchFlow } from './controllers/MatchFlow';
import { IBoosterClickHandler, IMatchEndHandler, ISwipeHandler, ITileClickHandler } from './events/MatchEvents';
import { IBoardView } from './IBoardView';
import { IBoostersView } from './IBoostersView';
import { ILogger } from './ILogger';

// См. docs/architecture/game/composition.md#game-controller
export class GameController extends AbstractDispatcher<IMatchEndHandler>
    implements ITileClickHandler, ISwipeHandler, IBoosterClickHandler {

    private _game: GameSession;
    private _boardView: IBoardView;
    private _boostersView: IBoostersView;
    private _logger: ILogger;
    private _flow: MatchFlow = new MatchFlow();
    private _selectedBooster: BoosterType | null = null;
    private _firstCell: ICell = null;
    private _pickedCell: ICell = null;

    constructor(game: GameSession, boardView: IBoardView, boostersView: IBoostersView, logger: ILogger) {
        super();
        this._game = game;
        this._boardView = boardView;
        this._boostersView = boostersView;
        this._logger = logger;
        this._boardView.AddHandler(this);
        this._boardView.AddSwipeHandler(this);
        this._boostersView.AddHandler(this);
    }

    public Dispose(): void {
        this._boardView.RemoveHandler(this);
        this._boardView.RemoveSwipeHandler(this);
        this._boostersView.RemoveHandler(this);
        this.RemoveAll();
    }

    public Start(): void {
        this._flow.Reset();
        this.clearSelection();
        this._game.Start();
        this._boardView.Build();
    }

    public ExpireTimer(): void {
        if (this._game.State !== GameState.Playing) {
            return;
        }
        this._game.ExpireTimer();
        this.notifyFinished();
    }

    public OnTileClick(cell: ICell): void {
        if (!this.canInput()) {
            return;
        }
        if (this._selectedBooster !== null) {
            this.handleBoosterTarget(cell);
            return;
        }
        if (this._game.Accepts(TileInteractionType.Click)) {
            this.playTurn(this._game.ClickCell(cell.Row, cell.Col), cell);
            return;
        }
        if (this._game.Accepts(TileInteractionType.Swap)) {
            this.clickSwap(cell);
            return;
        }
        this._logger.Error('GameController: режим не принимает ни клик, ни обмен');
    }

    private clickSwap(cell: ICell): void {
        const picked = this._pickedCell;
        if (picked === null || Cell.Same(picked, cell) || !Cell.IsNeighbor(picked, cell)) {
            this.pickCell(cell);
            return;
        }
        this.clearPicked();
        this.playTurn(this._game.SwapCells(picked, cell), cell);
    }

    public OnSwipe(from: ICell, to: ICell): void {
        if (!this.canInput() || this._selectedBooster !== null) {
            return;
        }
        if (!this._game.Accepts(TileInteractionType.Swap)) {
            this.OnTileClick(from);
            return;
        }
        this.clearPicked();
        this.playTurn(this._game.SwapCells(from, to), from);
    }

    private pickCell(cell: ICell): void {
        const same = this._pickedCell !== null && Cell.Same(this._pickedCell, cell);
        this._pickedCell = same ? null : cell;
        this._boardView.SetSelected(this._pickedCell);
    }

    private clearPicked(): void {
        if (this._pickedCell === null) {
            return;
        }
        this._pickedCell = null;
        this._boardView.SetSelected(null);
    }

    public OnBoosterClick(type: BoosterType): void {
        if (!this.canInput()) {
            return;
        }
        if (this._selectedBooster === type) {
            this.clearSelection();
            return;
        }
        if (!this._game.TrySelectBooster(type)) {
            this._boostersView.PlayUnavailable(type);
            return;
        }
        this._selectedBooster = type;
        this._firstCell = null;
        this.clearPicked();
        this._boostersView.Select(type);
    }

    private handleBoosterTarget(cell: ICell): void {
        const selected = this._selectedBooster;
        if (selected === null) {
            return;
        }
        const booster = this._game.Rules.GetBooster(selected);
        if (!booster) {
            this.clearSelection();
            return;
        }
        if (booster.targeting === BoosterTargeting.Pair) {
            this.handlePairTarget(cell, booster.type);
            return;
        }
        const result = this._game.UseBooster(booster.type, [cell]);
        if (!result.Accepted) {
            this._boardView.PlayInvalid(cell);
            return;
        }
        this.clearSelection();
        this.playTurn(result, cell);
    }

    private handlePairTarget(cell: ICell, type: BoosterType): void {
        if (!this._firstCell) {
            this._firstCell = cell;
            this._boardView.SetSelected(cell);
            return;
        }
        if (Cell.Same(this._firstCell, cell)) {
            this._firstCell = null;
            this._boardView.SetSelected(null);
            return;
        }
        const first = this._firstCell;
        this._firstCell = null;
        this._boardView.SetSelected(null);
        const result = this._game.UseBooster(type, [first, cell]);
        if (!result.Accepted) {
            this._boardView.PlayInvalid(cell);
            return;
        }
        this.clearSelection();
        this.playTurn(result, cell);
    }

    private playTurn(result: ITurnResult, cell: ICell): void {
        if (!result.Accepted) {
            this._boardView.PlayInvalid(cell);
            return;
        }
        this._flow.TryBeginTurn();
        this._boardView.Lock();
        const done = () => {
            this._flow.TryEndTurn();
            this._boardView.Unlock();
            this.notifyFinished();
        };
        this._boardView.PlaySteps(result.Steps).then(done, (error) => {
            this._logger.Error('GameController: ошибка анимации хода: ' + error);
            done();
        });
    }

    private canInput(): boolean {
        return this._flow.CanAcceptInput && this._game.State === GameState.Playing;
    }

    private notifyFinished(): void {
        if (this._game.State !== GameState.Finished || !this._flow.TryEnd()) {
            return;
        }
        const result = this._game.Result;
        this._dispatcher.Post((handler) => handler.OnMatchEnded(result));
    }

    private clearSelection(): void {
        this._selectedBooster = null;
        this._firstCell = null;
        this._pickedCell = null;
        this._boostersView.ClearSelection();
        this._boardView.SetSelected(null);
    }
}
