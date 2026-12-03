import { IInteraction, REJECTED_OUTCOME, TileInteractionType } from '../InstructionTypes';
import { ITurnContextParts } from './TurnContext';
import { ITurnHooks } from './TurnHooks';
import { ITurnOutcome, ITurnStep } from './TurnResult';

/** Части сессии, нужные стратегии хода: их готовит `GameSessionBuilder` к третьей фазе. */
export interface ITurnResolverParts extends ITurnContextParts {
    /** Словарь взаимодействий режима: чего в нём нет, тот обработчик не регистрируется. */
    readonly Interactions: TileInteractionType[];
}

/** Обработчик одного типа взаимодействия: получает намерение целиком и проводит ход. */
export interface ITurnIntentHandler {
    (intent: IInteraction): ITurnOutcome;
}

/**
 * Стратегия хода режима: единственное место, где живёт алгоритм одного хода.
 *
 * Отказ режима выражается отсутствием обработчика, а не кодом; реализацию выбирает
 * `IInstructionsFactory.CreateResolver`, так что `GameSession` режим не знает.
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

/** Стратегия хода собирается по ссылке на сессию: резолверу нужны хуки, а хуки — это сама сессия. */
export interface ITurnResolverFactory {
    CreateResolver(hooks: ITurnHooks): ITurnResolver;
}

/**
 * База стратегии хода: реестр обработчиков, наполняемый режимом.
 *
 * `Register` принимает только типы из словаря `Interactions`, поэтому словарь и код
 * стратегии не могут разойтись; пустой реестр отклоняет любое намерение.
 */
export abstract class TurnResolver implements ITurnResolver {
    private _allowed: TileInteractionType[];
    private _handlers: Map<TileInteractionType, ITurnIntentHandler> = new Map();

    /** Словарь режима приходит из инструкций: `GameSessionBuilder` передаёт его в фабрику. */
    public constructor(interactions: TileInteractionType[] = []) {
        this._allowed = (interactions || []).slice();
    }

    /** Зарегистрировать обработчик действия; тип не из словаря режима игнорируется. */
    protected Register(type: TileInteractionType, handler: ITurnIntentHandler): void {
        if (this._allowed.indexOf(type) < 0) {
            return;
        }
        this._handlers.set(type, handler);
    }

    public Execute(intent: IInteraction): ITurnOutcome {
        if (!intent || !intent.Cells || intent.Cells.length === 0) {
            return REJECTED_OUTCOME;
        }
        const handler = this._handlers.get(intent.Type);
        return handler ? handler(intent) : REJECTED_OUTCOME;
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
