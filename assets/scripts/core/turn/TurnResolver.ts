import { Board } from '../Board';
import { BoosterInventory } from '../BoosterInventory';
import { BoosterRules, BoosterType } from '../BoosterRules';
import { ICell } from '../Cell';
import { IInteraction, REJECTED_OUTCOME, TileInteractionType } from '../InstructionTypes';
import { MovesCounter } from '../MovesCounter';
import { IRandom } from '../Random';
import { ScoreCounter } from '../ScoreCounter';
import { ITurnHooks } from './TurnHooks';
import { ITurnRules } from './TurnRules';
import { ITurnOutcome, ITurnStep } from './TurnResult';

/** Части сессии, нужные стратегии хода: их готовит `GameSessionBuilder` к третьей фазе. */
export interface ITurnResolverParts {
    readonly Board: Board;
    readonly TurnRules: ITurnRules;
    readonly Rules: BoosterRules;
    readonly Score: ScoreCounter;
    readonly Moves: MovesCounter;
    readonly Boosters: BoosterInventory;
    readonly Hooks: ITurnHooks;
    /** Генератор сессии: один на доску и спавнер супер-тайлов. */
    readonly Random: IRandom;
}

/**
 * Стратегия хода режима: единственное место, где живёт алгоритм одного хода.
 *
 * `Execute` — диспетчер намерений: раскладывает `IInteraction` на обработчик конкретного
 * действия (`Click` / `Swap` / `UseBooster`). Наследник переопределяет только те обработчики,
 * чьи типы объявлены в словаре его режима (`IGameSessionInstructions.Interactions`),
 * поэтому отказ режима выражается отсутствием типа в словаре, а не кодом.
 * Реализацию выбирает `IInstructionsFactory.CreateResolver`, так что `GameSession`
 * режим не знает и работает только с этим интерфейсом.
 */
export interface ITurnResolver {
    /** Единственный вход стратегии: маршрутизирует намерение игрока на обработчик режима. */
    Execute(intent: IInteraction): ITurnOutcome;
    /** Подготовка поля к старту матча (например, гарантировать доступный ход). */
    EnsureStart(): void;
    /** Есть ли на поле ход; режим, которому перемешивание не нужно, наследует `true`. */
    HasAvailableMove(): boolean;
    /** Перемешать поле, когда ходов нет: `true`, если режим это сделал. */
    TryShuffle(steps: ITurnStep[]): boolean;
}

/**
 * База стратегии хода: обработчики по умолчанию отклоняют действие,
 * подготовка поля и перемешивание ничего не делают.
 */
export abstract class TurnResolver implements ITurnResolver {
    public Execute(intent: IInteraction): ITurnOutcome {
        if (!intent || !intent.Cells || intent.Cells.length === 0) {
            return REJECTED_OUTCOME;
        }
        switch (intent.Type) {
            case TileInteractionType.Click:
                return this.Click(intent.Cells[0]);
            case TileInteractionType.Swap:
                return intent.Cells.length > 1
                    ? this.Swap(intent.Cells[0], intent.Cells[1])
                    : REJECTED_OUTCOME;
            case TileInteractionType.UseBooster:
                return this.UseBooster(intent.Booster, intent.Cells);
            default:
                return REJECTED_OUTCOME;
        }
    }

    protected Click(cell: ICell): ITurnOutcome {
        return REJECTED_OUTCOME;
    }

    protected Swap(first: ICell, second: ICell): ITurnOutcome {
        return REJECTED_OUTCOME;
    }

    protected UseBooster(type: BoosterType, cells: ICell[]): ITurnOutcome {
        return REJECTED_OUTCOME;
    }

    public HasAvailableMove(): boolean {
        return true;
    }

    public TryShuffle(steps: ITurnStep[]): boolean {
        return false;
    }

    public EnsureStart(): void {
        // По умолчанию поле к старту готовить не нужно.
    }
}
