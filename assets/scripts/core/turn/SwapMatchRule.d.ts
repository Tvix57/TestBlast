import { ICell } from '../Cell';
import { SpawnShape } from '../SpawnShape';
import { ITurnStep } from './TurnResult';

// См. docs/architecture/core/turn/contracts.md#IMatchResult
export interface IMatchResult {
    Cells: ICell[];
    LargestSize: number;
    LargestCells: ICell[];
    SpawnPreference: ICell;
    Shape?: SpawnShape;
}

// См. docs/architecture/core/turn/contracts.md#ISwapMatchRule
export interface ISwapMatchRule {
    Collect(first: ICell, second: ICell): IMatchResult;
    Continue(steps: ITurnStep[]): void;
}
