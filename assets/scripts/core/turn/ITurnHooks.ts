import { GameResult } from '../GameResult';
import { ITurnStep } from './TurnResult';

/**
 * Обратная связь резолвера хода с сессией.
 *
 * Резолвер создаётся последним — в конструкторе `GameSession`, когда сессия уже собрана,
 * поэтому вместо замыканий он получает этот узкий порт.
 */
export interface ITurnHooks {
    /** Проверить итог хода и перемешать поле, если ходов больше нет. */
    ResolveTurnEnd(steps: ITurnStep[]): void;
    /** Проверить победу/поражение: `GameResult.None` — матч продолжается. */
    CheckEndGame(): GameResult;
}
