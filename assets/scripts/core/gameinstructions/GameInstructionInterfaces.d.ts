import { Board } from '../Board';
import { BoosterInventory } from '../BoosterInventory';
import { BoosterRules } from '../BoosterRules';
import { IGameConfig } from '../Config';
import { TileInteractionType } from '../InstructionTypes';
import { MatchTimer } from '../MatchTimer';
import { MovesCounter } from '../MovesCounter';
import { ScoreCounter } from '../ScoreCounter';

// См. docs/architecture/core/instructions.md#IGameSessionContext
export interface IGameSessionContext {
    readonly Board: Board;
    readonly Config: IGameConfig;
    readonly Score: ScoreCounter;
    readonly Moves: MovesCounter;
    readonly Timer: MatchTimer;
    readonly Boosters: BoosterInventory;
    readonly Rules: BoosterRules;
    readonly TargetScore: number;
    readonly Goals: IWinGoalInstruction[];
}

// См. docs/architecture/core/instructions.md#IWinGoalInstruction
export interface IWinGoalInstruction {
    GetProgress(context: IGameSessionContext): number;
    GetTarget(context: IGameSessionContext): number;
    IsCompleted(context: IGameSessionContext): boolean;
    Describe(context: IGameSessionContext): string;
}

// См. docs/architecture/core/instructions.md#IWinConditionInstruction
export interface IWinConditionInstruction {
    IsSatisfied(context: IGameSessionContext): boolean;
}

// См. docs/architecture/core/instructions.md#ILoseConditionInstruction
export interface ILoseConditionInstruction {
    IsSatisfied(context: IGameSessionContext): boolean;
}

// См. docs/architecture/core/instructions.md#IGameSessionInstructions
export interface IGameSessionInstructions {
    Interactions: TileInteractionType[];
    Goals: IWinGoalInstruction[];
    WinConditions: IWinConditionInstruction[];
    LoseConditions: ILoseConditionInstruction[];
}
