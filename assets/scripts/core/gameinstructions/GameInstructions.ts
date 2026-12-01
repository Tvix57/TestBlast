import { BlastTurnResolver } from '../blast/BlastTurnResolver';
import { GameMode } from '../GameMode';
import { TileInteractionType } from '../InstructionTypes';
import { Match3TurnResolver } from '../match3/Match3TurnResolver';
import { ITurnResolver, ITurnResolverParts } from '../turn/TurnResolver';
import {
    IGameSessionContext, IGameSessionInstructions, ILoseConditionInstruction,
    IWinConditionInstruction, IWinGoalInstruction
} from './GameInstructionInterfaces';
import { IInstructionsFactory } from './IInstructionsFactory';

export class ScoreGoalInstruction implements IWinGoalInstruction {
    /** Цель по очкам известна на момент сборки инструкций; без неё берётся `context.TargetScore`. */
    constructor(private _targetScore: number = null) {}

    public GetProgress(context: IGameSessionContext): number {
        return context.Score.Get();
    }

    public GetTarget(context: IGameSessionContext): number {
        return this._targetScore === null ? context.TargetScore : this._targetScore;
    }

    public IsCompleted(context: IGameSessionContext): boolean {
        return context.Score.Get() >= this.GetTarget(context);
    }

    public Describe(context: IGameSessionContext): string {
        return 'Набрать ' + this.GetTarget(context) + ' очков';
    }
}

/** Победа: продержаться указанное число ходов (в бесконечном режиме без лимита ходов). */
export class MovesGoalInstruction implements IWinGoalInstruction {
    constructor(private _targetMoves: number) {}

    public GetProgress(context: IGameSessionContext): number {
        return context.Moves.Made;
    }

    public GetTarget(context: IGameSessionContext): number {
        return this._targetMoves;
    }

    public IsCompleted(context: IGameSessionContext): boolean {
        return context.Moves.Made >= this._targetMoves;
    }

    public Describe(context: IGameSessionContext): string {
        return 'Продержаться ' + this._targetMoves + ' ходов';
    }
}

/** Победа: продержаться указанное число секунд. */
export class TimeGoalInstruction implements IWinGoalInstruction {
    constructor(private _targetTime: number) {}

    public GetProgress(context: IGameSessionContext): number {
        return context.Timer.Elapsed;
    }

    public GetTarget(context: IGameSessionContext): number {
        return this._targetTime;
    }

    public IsCompleted(context: IGameSessionContext): boolean {
        return context.Timer.Elapsed >= this._targetTime;
    }

    public Describe(context: IGameSessionContext): string {
        return 'Продержаться ' + this._targetTime + ' секунд';
    }
}

export class AllGoalsCompletedWinCondition implements IWinConditionInstruction {
    public IsSatisfied(context: IGameSessionContext): boolean {
        return context.Goals.length > 0 && context.Goals.every((goal) => goal.IsCompleted(context));
    }
}

export class MovesExhaustedLoseCondition implements ILoseConditionInstruction {
    /** Единый источник истины «ходы кончились» — предикат самого счётчика ходов. */
    public IsSatisfied(context: IGameSessionContext): boolean {
        return !context.Moves.CanSpend();
    }
}

export class TimeExpiredLoseCondition implements ILoseConditionInstruction {
    public IsSatisfied(context: IGameSessionContext): boolean {
        return context.Timer.IsExpired;
    }
}

export class GameInstructions {
    public static Clone(instructions: IGameSessionInstructions): IGameSessionInstructions {
        return {
            Interactions: instructions.Interactions.slice(),
            Goals: instructions.Goals.slice(),
            WinConditions: instructions.WinConditions.slice(),
            LoseConditions: instructions.LoseConditions.slice()
        };
    }

    /**
     * Основа blast: словарь взаимодействий режима — клик по группе и бустеры.
     * Цель и условия добавляются частями матча через `SetScoreGoal` / `AddMovesLoseCondition` / `AddTimeLoseCondition`.
     */
    public static CreateBlast(): IGameSessionInstructions {
        return {
            Interactions: [TileInteractionType.Click, TileInteractionType.UseBooster],
            Goals: [],
            WinConditions: [],
            LoseConditions: []
        };
    }

    /** Основа match-3: свайп и бустеры, без правил победы и поражения. */
    public static CreateMatch3(): IGameSessionInstructions {
        return {
            Interactions: [TileInteractionType.Swap, TileInteractionType.UseBooster],
            Goals: [],
            WinConditions: [],
            LoseConditions: []
        };
    }

    /** Добавить цель по очкам и вытекающее из неё условие победы. */
    public static SetScoreGoal(instructions: IGameSessionInstructions, targetScore: number): IGameSessionInstructions {
        return GameInstructions.replaceGoal(instructions, new ScoreGoalInstruction(targetScore));
    }

    /** Добавить цель «продержаться N ходов» и вытекающее условие победы. */
    public static AddMovesGoal(instructions: IGameSessionInstructions, targetMoves: number): IGameSessionInstructions {
        return GameInstructions.replaceGoal(instructions, new MovesGoalInstruction(targetMoves));
    }

    /** Добавить цель «продержаться N секунд» и вытекающее условие победы. */
    public static AddTimeGoal(instructions: IGameSessionInstructions, targetTime: number): IGameSessionInstructions {
        return GameInstructions.replaceGoal(instructions, new TimeGoalInstruction(targetTime));
    }

    private static replaceGoal(instructions: IGameSessionInstructions, goal: IWinGoalInstruction): IGameSessionInstructions {
        const type = goal.constructor;
        const goals = instructions.Goals.filter((item) => item.constructor !== type);
        goals.push(goal);
        instructions.Goals = goals;
        if (!instructions.WinConditions.some((condition) => condition instanceof AllGoalsCompletedWinCondition)) {
            instructions.WinConditions.push(new AllGoalsCompletedWinCondition());
        }
        return instructions;
    }

    /** Добавить поражение по исчерпанию ходов. */
    public static AddMovesLoseCondition(instructions: IGameSessionInstructions): IGameSessionInstructions {
        if (!instructions.LoseConditions.some((condition) => condition instanceof MovesExhaustedLoseCondition)) {
            instructions.LoseConditions.push(new MovesExhaustedLoseCondition());
        }
        return instructions;
    }

    /** Добавить поражение по истечении времени. */
    public static AddTimeLoseCondition(instructions: IGameSessionInstructions): IGameSessionInstructions {
        if (!instructions.LoseConditions.some((condition) => condition instanceof TimeExpiredLoseCondition)) {
            instructions.LoseConditions.push(new TimeExpiredLoseCondition());
        }
        return instructions;
    }
}

/** Инструкции blast: клик по группе, бустеры и проверка доступного хода. */
export class BlastInstructionsFactory implements IInstructionsFactory {
    public Create(): IGameSessionInstructions {
        return GameInstructions.CreateBlast();
    }

    public CreateResolver(parts: ITurnResolverParts): ITurnResolver {
        return new BlastTurnResolver(
            parts.Board, parts.TurnRules, parts.Rules, parts.Score,
            parts.Moves, parts.Boosters, parts.Hooks, parts.Random
        );
    }
}

/** Инструкции match-3: свайп и линии. */
export class Match3InstructionsFactory implements IInstructionsFactory {
    public Create(): IGameSessionInstructions {
        return GameInstructions.CreateMatch3();
    }

    public CreateResolver(parts: ITurnResolverParts): ITurnResolver {
        return new Match3TurnResolver(
            parts.Board, parts.TurnRules, parts.Rules, parts.Score,
            parts.Moves, parts.Boosters, parts.Hooks, parts.Random
        );
    }
}

/** Реестр фабрик инструкций: единственное место, где режим превращается в фабрику. */
export class GameModeFactories {
    private static readonly FACTORIES: ReadonlyMap<GameMode, () => IInstructionsFactory> = new Map<
        GameMode, () => IInstructionsFactory
    >([
        [GameMode.Blast, () => new BlastInstructionsFactory()],
        [GameMode.Match3, () => new Match3InstructionsFactory()]
    ]);

    /** Новая фабрика инструкций для режима; неизвестный режим — ошибка, а не тихий откат в Blast. */
    public static Resolve(mode: GameMode): IInstructionsFactory {
        const create = GameModeFactories.FACTORIES.get(mode);
        if (!create) {
            throw new Error(`Неизвестный режим игры: ${mode}`);
        }
        return create();
    }
}

/** Публичный контракт инструкций остаётся доступным через фасад `GameInstructions`. */
export { REJECTED_OUTCOME, TileInteractionType } from '../InstructionTypes';
