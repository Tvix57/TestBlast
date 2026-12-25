import { Cell, ICell } from '../Cell';
import { SpawnShape } from '../SpawnShape';
import { MatchGroups } from '../turn/MatchGroups';
import { SwapMatchRuleBase } from '../turn/SwapMatchRuleBase';
import { TurnContext } from '../turn/TurnContext';
import { IMatchResult } from '../turn/SwapMatchRule';
import { BlastFieldRules } from './BlastFieldRules';

// См. docs/features/blast.md#group-swap-rule
export class GroupSwapRule extends SwapMatchRuleBase {
    constructor(private _context: TurnContext) {
        super();
    }

    public Collect(first: ICell, second: ICell): IMatchResult {
        const merged = MatchGroups.Merge(this.collectGroups(first, second), this._context.Board.Columns);
        return {
            Cells: merged.Cells,
            LargestSize: merged.LargestSize,
            LargestCells: merged.LargestCells,
            SpawnPreference: second,
            Shape: SpawnShape.Group
        };
    }

    private collectGroups(first: ICell, second: ICell): ICell[][] {
        const groups: ICell[][] = [];
        const firstGroup = this.groupAt(first);
        if (firstGroup.length > 0) {
            groups.push(firstGroup);
        }
        if (GroupSwapRule.contains(firstGroup, second)) {
            return groups;
        }
        const secondGroup = this.groupAt(second);
        if (secondGroup.length > 0) {
            groups.push(secondGroup);
        }
        return groups;
    }

    private groupAt(cell: ICell): ICell[] {
        const group = BlastFieldRules.FindGroup(this._context.Board, cell.Row, cell.Col);
        return group.length < this._context.MinGroupSize ? [] : group;
    }

    private static contains(group: ICell[], cell: ICell): boolean {
        return !!cell && group.some((item) => Cell.Same(item, cell));
    }
}
