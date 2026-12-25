import { Cell, ICell } from '../Cell';
import { TurnContext } from '../turn/TurnContext';
import { TurnOutcome } from '../turn/TurnOutcome';
import { ISwapStep, ITurnOutcome, ITurnStep } from '../turn/TurnResult';
import { TurnStepType } from '../turn/TurnStepType';
import { Match3Cascade } from './Match3Cascade';

// См. docs/features/match3.md#match3-swap-feature
export class Match3SwapFeature {
    constructor(private _context: TurnContext, private _cascade: Match3Cascade) {}

    public Swap(first: ICell, second: ICell): ITurnOutcome {
        if (!this.isSwappable(first, second)) {
            return TurnOutcome.Rejected();
        }
        this._context.Board.Swap(first, second);

        const matched = this._cascade.Collect(first, second);
        if (matched.Cells.length === 0) {
            this._context.Board.Swap(first, second);
            return TurnOutcome.Rejected();
        }

        const steps: ITurnStep[] = [{ Type: TurnStepType.Swap, First: first, Second: second } as ISwapStep];
        this._cascade.Run(steps, matched, true);
        this._context.Hooks.ResolveTurnEnd(steps);
        return TurnOutcome.Accepted(steps);
    }

    private isSwappable(first: ICell, second: ICell): boolean {
        if (!Cell.IsNeighbor(first, second)) {
            return false;
        }
        return this.hasTile(first) && this.hasTile(second);
    }

    private hasTile(cell: ICell): boolean {
        const board = this._context.Board;
        return board.IsPlayable(cell.Row, cell.Col) && !!board.GetTile(cell.Row, cell.Col);
    }
}
