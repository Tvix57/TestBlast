import { BoosterType } from '../../core/BoosterRules';
import { ICell } from '../../core/Cell';
import { GameResult } from '../../core/GameResult';

/**
 * Каналы игровых событий: вид рассылает, игра подписывается.
 * Вместо полей-колбэков у видов — интерфейс события и `AbstractDispatcher` на стороне отправителя.
 */

/** Клик по тайлу поля: рассылает доска (`BoardController`). */
export interface ITileClickHandler {
    OnTileClick(cell: ICell): void;
}

/** Свайп с тайла на соседнюю клетку: рассылает доска (`BoardController`). */
export interface ISwipeHandler {
    OnSwipe(from: ICell, to: ICell): void;
}

/** Клик по кнопке бустера: рассылает панель бустеров. */
export interface IBoosterClickHandler {
    OnBoosterClick(type: BoosterType): void;
}

/** Финал матча: рассылает игровой контроллер сцене. */
export interface IMatchEndHandler {
    OnMatchEnded(result: GameResult): void;
}
