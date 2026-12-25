import { GameResult } from '../GameResult';
import { ITurnStep } from './TurnResult';

// См. docs/architecture/core/turn/contracts.md#ITurnHooks
export interface ITurnHooks {
    ResolveTurnEnd(steps: ITurnStep[]): void;
    CheckEndGame(): GameResult;
}
