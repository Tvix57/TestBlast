import { Board } from '../Board';

// См. docs/architecture/core/turn/contracts.md#IFieldRules
export interface IFieldRules {
    HasAvailableMove(board: Board, minGroupSize: number): boolean;
}
