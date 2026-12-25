import { TileView } from './TileView';
import { IBoardZoneSize } from './layout/BoardLayout';

// См. docs/architecture/game/board.md#IBoardStage
export interface IBoardStage {
    CreateTileView(): TileView | null;
    ReleaseTileView(view: TileView): void;
    ClearTiles(): void;
    GetGridSize(): IBoardZoneSize;
    ReportError(message: string): void;
}
