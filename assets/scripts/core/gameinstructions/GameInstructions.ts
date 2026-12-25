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

// См. docs/architecture/core/instructions.md#game-instructions
export class ScoreGoalInstruction implements IWinGoalInstruction {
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

// См. docs/architecture/core/instructions.md#game-instructions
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

// См. docs/architecture/core/instructions.md#game-instructions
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

// См. docs/architecture/core/instructions.md#game-instructions
export class AllGoalsCompletedWinCondition implements IWinConditionInstruction {
    public IsSatisfied(context: IGameSessionContext): boolean {
        return context.Goals.length > 0 && context.Goals.every((goal) => goal.IsCompleted(context));
    }
}

// См. docs/architecture/core/instructions.md#game-instructions
export class MovesExhaustedLoseCondition implements ILoseConditionInstruction {
    public IsSatisfied(context: IGameSessionContext): boolean {
        return !context.Moves.CanSpend();
    }
}

// См. docs/architecture/core/instructions.md#game-instructions
export class TimeExpiredLoseCondition implements ILoseConditionInstruction {
    public IsSatisfied(context: IGameSessionContext): boolean {
        return context.Timer.IsExpired;
    }
}

// См. docs/architecture/core/instructions.md#game-instructions
export class GameInstructions {
    public static Clone(instructions: IGameSessionInstructions): IGameSessionInstructions {
        return {
            Interactions: instructions.Interactions.slice(),
            Goals: instructions.Goals.slice(),
            WinConditions: instructions.WinConditions.slice(),
            LoseConditions: instructions.LoseConditions.slice()
        };
    }

    public static CreateBlast(): IGameSessionInstructions {
        return {
            Interactions: [TileInteractionType.Click, TileInteractionType.UseBooster],
            Goals: [],
            WinConditions: [],
            LoseConditions: []
        };
    }

    public static CreateMatch3(): IGameSessionInstructions {
        return {
            Interactions: [TileInteractionType.Swap, TileInteractionType.UseBooster],
            Goals: [],
            WinConditions: [],
            LoseConditions: []
        };
    }

    public static SetScoreGoal(instructions: IGameSessionInstructions, targetScore: number): IGameSessionInstructions {
        return GameInstructions.replaceGoal(instructions, new ScoreGoalInstruction(targetScore));
    }

    public static AddMovesGoal(instructions: IGameSessionInstructions, targetMoves: number): IGameSessionInstructions {
        return GameInstructions.replaceGoal(instructions, new MovesGoalInstruction(targetMoves));
    }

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

    public static AddMovesLoseCondition(instructions: IGameSessionInstructions): IGameSessionInstructions {
        if (!instructions.LoseConditions.some((condition) => condition instanceof MovesExhaustedLoseCondition)) {
            instructions.LoseConditions.push(new MovesExhaustedLoseCondition());
        }
        return instructions;
    }

    public static AddTimeLoseCondition(instructions: IGameSessionInstructions): IGameSessionInstructions {
        if (!instructions.LoseConditions.some((condition) => condition instanceof TimeExpiredLoseCondition)) {
            instructions.LoseConditions.push(new TimeExpiredLoseCondition());
        }
        return instructions;
    }
}

// См. docs/architecture/core/instructions.md#game-instructions
export class BlastInstructionsFactory implements IInstructionsFactory {
    public Create(): IGameSessionInstructions {
        return GameInstructions.CreateBlast();
    }

    public CreateResolver(parts: ITurnResolverParts): ITurnResolver {
        return new BlastTurnResolver(parts);
    }
}

// См. docs/architecture/core/instructions.md#game-instructions
export class Match3InstructionsFactory implements IInstructionsFactory {
    public Create(): IGameSessionInstructions {
        return GameInstructions.CreateMatch3();
    }

    public CreateResolver(parts: ITurnResolverParts): ITurnResolver {
        return new Match3TurnResolver(parts);
    }
}

// См. docs/architecture/core/instructions.md#game-instructions
export class GameModeFactories {
    private static readonly FACTORIES: ReadonlyMap<GameMode, () => IInstructionsFactory> = new Map<
        GameMode, () => IInstructionsFactory
    >([
        [GameMode.Blast, () => new BlastInstructionsFactory()],
        [GameMode.Match3, () => new Match3InstructionsFactory()]
    ]);

    public static Resolve(mode: GameMode): IInstructionsFactory {
        const create = GameModeFactories.FACTORIES.get(mode);
        if (!create) {
            throw new Error(`Неизвестный режим игры: ${mode}`);
        }
        return create();
    }
}

export { REJECTED_OUTCOME, TileInteractionType } from '../InstructionTypes';
