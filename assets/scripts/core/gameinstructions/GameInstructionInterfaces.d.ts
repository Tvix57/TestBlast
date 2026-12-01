import { Board } from '../Board';
import { BoosterInventory } from '../BoosterInventory';
import { BoosterRules } from '../BoosterRules';
import { IGameConfig } from '../Config';
import { TileInteractionType } from '../InstructionTypes';
import { MatchTimer } from '../MatchTimer';
import { MovesCounter } from '../MovesCounter';
import { ScoreCounter } from '../ScoreCounter';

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

export interface IWinGoalInstruction {
    GetProgress(context: IGameSessionContext): number;
    GetTarget(context: IGameSessionContext): number;
    IsCompleted(context: IGameSessionContext): boolean;
    Describe(context: IGameSessionContext): string;
}

export interface IWinConditionInstruction {
    IsSatisfied(context: IGameSessionContext): boolean;
}

export interface ILoseConditionInstruction {
    IsSatisfied(context: IGameSessionContext): boolean;
}

/**
 * Правила режима, собранные под текущий матч.
 *
 * `Interactions` — словарь допустимых взаимодействий: чего в нём нет, то сессия отклоняет
 * ещё до обращения к стратегии. Механику самих действий задаёт стратегия хода (`ITurnResolver`).
 */
export interface IGameSessionInstructions {
    Interactions: TileInteractionType[];
    Goals: IWinGoalInstruction[];
    WinConditions: IWinConditionInstruction[];
    LoseConditions: ILoseConditionInstruction[];
}
