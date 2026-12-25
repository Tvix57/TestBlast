import { Board } from '../../core/Board';
import { ICell } from '../../core/Cell';
import { IAnimationConfig } from '../../core/Config';
import { AbstractDispatcher, Dispatcher } from '../../core/Dispatcher';
import { ActionEpoch } from '../../core/state/ActionEpoch';
import { ITurnStep } from '../../core/turn/TurnResult';
import { ITileClickHandler, ISwipeHandler } from '../events/MatchEvents';
import { IBoardStage } from '../IBoardStage';
import { BoardLayout } from '../layout/BoardLayout';
import { ISwipeVector } from '../tile/TileSwipe';
import { BoardActivity, BoardActivityMachine } from './BoardActivityMachine';
import { StepPresenterRegistry } from './steps/StepPresenterRegistry';
import { StepScene } from './steps/StepScene';
import { TileStage } from './TileStage';

// См. docs/architecture/game/board.md#board-controller
export class BoardController extends AbstractDispatcher<ITileClickHandler> {
    private _stage: IBoardStage;
    private _board: Board = null;
    private _tiles: TileStage;
    private _scene: StepScene;
    private _animation: IAnimationConfig;
    private _presenters: StepPresenterRegistry = StepPresenterRegistry.Default();
    private readonly _epoch: ActionEpoch = new ActionEpoch();
    private _activity: BoardActivityMachine;
    private readonly _swipes: Dispatcher<ISwipeHandler> = new Dispatcher<ISwipeHandler>();

    constructor(stage: IBoardStage, board: Board, animation: IAnimationConfig) {
        super();
        this._stage = stage;
        this._board = board;
        this._tiles = new TileStage(stage, board ? board.Rows : 0, board ? board.Columns : 0);
        this._animation = animation;
        this._activity = new BoardActivityMachine(this._epoch);
        this._scene = new StepScene(this._tiles, animation, this._epoch);
    }

    public Lock(): void {
        this._activity.Enter(BoardActivity.Playing);
    }

    public Unlock(): void {
        if (!this._activity.TryExit(BoardActivity.Playing)) {
            return;
        }
        this.RefreshLayout();
    }

    public SetSelected(cell: ICell | null): void {
        this._tiles.Select(cell);
    }

    public OnTileClick(cell: ICell): void {
        if (this._activity.IsBusy) {
            return;
        }
        this._dispatcher.Post((handler) => handler.OnTileClick(cell));
    }

    public AddSwipeHandler(handler: ISwipeHandler): void {
        this._swipes.AddObserver(handler);
    }

    public RemoveSwipeHandler(handler: ISwipeHandler): void {
        this._swipes.RemoveObserver(handler);
    }

    public OnTileSwipe(cell: ICell, direction: ISwipeVector): void {
        if (this._activity.IsBusy || !cell || !direction) {
            return;
        }
        const target = this.neighbour(cell, direction);
        if (!target) {
            return;
        }
        this._swipes.Post((handler) => handler.OnSwipe(cell, target));
    }

    private neighbour(cell: ICell, direction: ISwipeVector): ICell | null {
        if (!this._board) {
            return null;
        }
        const row = cell.Row + (direction.dy > 0 ? -1 : direction.dy < 0 ? 1 : 0);
        const col = cell.Col + (direction.dx > 0 ? 1 : direction.dx < 0 ? -1 : 0);
        if (row === cell.Row && col === cell.Col) {
            return null;
        }
        return this._board.GetCell(row, col) || null;
    }

    public Dispose(): void {
        this._activity.Reset();
        this.RemoveAll();
        this._swipes.RemoveAll();
        this._tiles.Discard();
    }

    public async Build(): Promise<void> {
        const token = this.start(BoardActivity.Building);
        const animation = this._animation;

        if (!this._board || !animation) {
            this._activity.Reset();
            this._stage.ReportError('BoardController: Build вызван до Init');
            return;
        }

        this._tiles.Reset(this._board.Rows, this._board.Columns);
        this.updateMetrics();

        const appear: Promise<void>[] = [];
        const stagger = animation.board.appearStagger;
        try {
            this._board.GetPlacements().forEach((placement) => {
                const cell = placement.Cell;
                const view = this._tiles.Spawn(placement.Tile, cell, cell.Row);
                if (!view) {
                    return;
                }
                const delay = (cell.Row + cell.Col) * stagger;
                appear.push(view.PlayAppear(animation.board.appearDuration, delay, animation.board.appearEasing));
            });
        } catch (error) {
            this._activity.Reset();
            this._stage.ReportError('BoardController: не удалось собрать поле: ' + error);
            return;
        }

        await Promise.all(appear);
        this.complete(token);
    }

    public async PlaySteps(steps: ITurnStep[]): Promise<void> {
        const token = this._scene.Begin();
        for (let index = 0; index < steps.length; index++) {
            if (!this._scene.IsCurrent(token)) {
                return;
            }
            await this.playStep(steps[index]);
        }
    }

    public async PlayInvalid(cell: ICell): Promise<void> {
        const animation = this._animation;
        if (this._activity.IsBusy || !animation) {
            return;
        }
        const view = this._tiles.Get(cell);
        if (!view) {
            return;
        }
        const token = this.start(BoardActivity.Invalid);
        try {
            await view.PlayInvalid(animation.board.invalidShakeDuration, animation.board.invalidShakeOffset);
        } catch (error) {
        }
        this.complete(token);
    }

    public RefreshLayout(): void {
        if (!this._board || this._activity.IsBusy) {
            return;
        }
        this.updateMetrics();
        this._tiles.PlaceAll();
    }

    private start(activity: BoardActivity): number {
        return this._activity.Enter(activity);
    }

    private complete(token: number): void {
        if (!this._activity.IsCurrent(token)) {
            return;
        }
        this._activity.Reset();
        this.RefreshLayout();
    }

    private async playStep(step: ITurnStep): Promise<void> {
        const presenter = this._presenters.Resolve(step.Type);
        if (!presenter) {
            return;
        }
        await presenter.Present(step, this._scene);
    }

    private updateMetrics(): void {
        const board = this._board;
        if (!board) {
            return;
        }
        this._tiles.SetMetrics(BoardLayout.Fit(board.Rows, board.Columns, this._stage.GetGridSize(), board.CellGapRatio));
    }
}
