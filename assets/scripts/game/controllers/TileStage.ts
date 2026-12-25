import { Cell, ICell } from '../../core/Cell';
import { Tile } from '../../core/Tile';
import { IBoardStage } from '../IBoardStage';
import { BoardLayout, IBoardMetrics, IBoardPosition } from '../layout/BoardLayout';
import { TileView } from '../TileView';

// См. docs/architecture/game/board.md#tile-stage
export class TileStage {
    private _stage: IBoardStage;
    private _views: (TileView | null)[][] = [];
    private _byTileId: Map<number, TileView> = new Map();
    private _metrics: IBoardMetrics = { cellSize: 0, step: 0, boardWidth: 0, boardHeight: 0 };
    private _rows: number = 0;
    private _columns: number = 0;
    private _selected: ICell = null;

    constructor(stage: IBoardStage, rows: number = 0, columns: number = 0) {
        this._stage = stage;
        this._rows = rows;
        this._columns = columns;
        this._views = this.createIndex(rows, columns);
    }

    public Reset(rows: number, columns: number): void {
        this._rows = rows;
        this._columns = columns;
        this._views = this.createIndex(rows, columns);
        this._selected = null;
        this._byTileId.clear();
        this._stage.ClearTiles();
    }

    public Discard(): void {
        this._views = this.createIndex(this._rows, this._columns);
        this._selected = null;
        this._byTileId.clear();
    }

    public SetMetrics(metrics: IBoardMetrics): void {
        this._metrics = metrics;
    }

    public Select(cell: ICell | null): void {
        const previous = this._selected;
        this._selected = cell;
        if (previous && (!cell || !Cell.Same(previous, cell))) {
            this.highlight(previous, false);
        }
        if (cell) {
            this.highlight(cell, true);
        }
    }

    public Position(row: number, col: number): IBoardPosition {
        return BoardLayout.Position(this._rows || 1, this._columns || 1, this._metrics.step, row, col);
    }

    public Get(cell: ICell): TileView {
        if (!cell || !this.isInside(cell)) {
            return null;
        }
        return this.alive(this._views[cell.Row][cell.Col]);
    }

    public FindByTile(tile: Tile): TileView {
        if (!tile) {
            return null;
        }
        return this.alive(this._byTileId.get(tile.Id));
    }

    public Spawn(tile: Tile, cell: ICell, fromRow: number): TileView {
        const view = this._stage.CreateTileView();
        if (!view) {
            return null;
        }
        view.SetTile(tile, cell);
        view.SetCellSize(this._metrics.cellSize);
        const position = this.Position(fromRow, cell.Col);
        view.PlaceAt(position.x, position.y);
        this.set(cell, view);
        if (tile) {
            this._byTileId.set(tile.Id, view);
        }
        return view;
    }

    public Move(view: TileView, cell: ICell): void {
        if (!view) {
            return;
        }
        const previous = view.Cell;
        if (previous) {
            this.remove(previous, view);
        }
        view.SetCell(cell);
        this.set(cell, view);
    }

    public Place(view: TileView): void {
        const cell = view ? view.Cell : null;
        if (!cell) {
            return;
        }
        view.SetCellSize(this._metrics.cellSize);
        const position = this.Position(cell.Row, cell.Col);
        view.PlaceAt(position.x, position.y);
    }

    public PlaceAll(): void {
        if (!(this._metrics.cellSize > 0)) {
            return;
        }
        this._views.forEach((line) => {
            line.forEach((view) => {
                if (view && view.isValid && view.Cell) {
                    this.Place(view);
                }
            });
        });
    }

    public Destroy(view: TileView): void {
        if (!view || !view.isValid) {
            return;
        }
        if (view.Tile) {
            this._byTileId.delete(view.Tile.Id);
        }
        const cell = view.Cell;
        if (cell) {
            if (this._selected && Cell.Same(this._selected, cell)) {
                this._selected = null;
            }
            this.remove(cell, view);
        }
        this._stage.ReleaseTileView(view);
    }

    private createIndex(rows: number, columns: number): (TileView | null)[][] {
        const index: (TileView | null)[][] = [];
        for (let row = 0; row < rows; row++) {
            const line: (TileView | null)[] = [];
            for (let col = 0; col < columns; col++) {
                line.push(null);
            }
            index.push(line);
        }
        return index;
    }

    private highlight(cell: ICell, selected: boolean): void {
        const view = this.Get(cell);
        if (view) {
            view.PlaySelected(selected);
        }
    }

    private alive(view: TileView): TileView {
        return view && view.isValid ? view : null;
    }

    private remove(cell: ICell, view: TileView): void {
        if (this.Get(cell) === view) {
            this.set(cell, null);
        }
    }

    private set(cell: ICell, view: TileView): void {
        if (!cell || !this.isInside(cell)) {
            return;
        }
        this._views[cell.Row][cell.Col] = view;
    }

    private isInside(cell: ICell): boolean {
        const line = this._views[cell.Row];
        return !!line && cell.Col >= 0 && cell.Col < line.length;
    }
}
