import { BoosterType } from '../../core/BoosterRules';
import { ICell } from '../../core/Cell';
import { GameResult } from '../../core/GameResult';

// См. docs/architecture/game/composition.md#logger
// См. docs/architecture/game/composition.md#ITileClickHandler
export interface ITileClickHandler {
    OnTileClick(cell: ICell): void;
}

// См. docs/architecture/game/composition.md#ISwipeHandler
export interface ISwipeHandler {
    OnSwipe(from: ICell, to: ICell): void;
}

// См. docs/architecture/game/composition.md#IBoosterClickHandler
export interface IBoosterClickHandler {
    OnBoosterClick(type: BoosterType): void;
}

// См. docs/architecture/game/composition.md#IMatchEndHandler
export interface IMatchEndHandler {
    OnMatchEnded(result: GameResult): void;
}
