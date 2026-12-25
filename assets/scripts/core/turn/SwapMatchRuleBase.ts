import { ICell } from '../Cell';
import { IMatchResult, ISwapMatchRule } from './SwapMatchRule';
import { ITurnStep } from './TurnResult';

// См. docs/architecture/core/turn/contracts.md#swap-match-rule
export abstract class SwapMatchRuleBase implements ISwapMatchRule {
    public abstract Collect(first: ICell, second: ICell): IMatchResult;

    public Continue(_steps: ITurnStep[]): void {
    }
}
