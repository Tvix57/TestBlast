import { ITurnStep } from '../turn/TurnResult';
import { TurnFlow } from '../turn/TurnFlow';

/**
 * Стратегия хода match-3.
 *
 * У режима объявлен только свайп, поэтому клик и бустеры отклоняет база `TurnResolver`.
 * Механика свайпа, линий и каскадов появится на этапах 3.3–3.4 `MATCH3_PLAN.md` —
 * меняется только этот класс, `GameSession` и builder остаются прежними.
 *
 * TODO(3.3): заполнение поля без готовых линий (`EnsureStart`).
 */
export class Match3TurnResolver extends TurnFlow {
    /** Перемешивание match-3 пока считается успешным без изменения поля (заглушка плана). */
    public TryShuffle(steps: ITurnStep[]): boolean {
        return true;
    }
}
