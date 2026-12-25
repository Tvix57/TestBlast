import { Cell, ICell } from '../Cell';

// См. docs/architecture/core/turn/contracts.md#IMergedMatches
export interface IMergedMatches {
    Cells: ICell[];
    LargestSize: number;
    LargestCells: ICell[];
}

// См. docs/architecture/core/turn/contracts.md#match-groups
export class MatchGroups {
    public static Merge(groups: ICell[][], columns: number): IMergedMatches {
        const cells: ICell[] = [];
        const visited = new Set<number>();
        let largest: ICell[] = [];
        const sets = groups || [];
        for (let setIndex = 0; setIndex < sets.length; setIndex++) {
            const group = sets[setIndex];
            if (!group || group.length === 0) {
                continue;
            }
            if (group.length > largest.length) {
                largest = group;
            }
            for (let cellIndex = 0; cellIndex < group.length; cellIndex++) {
                const cell = group[cellIndex];
                const key = Cell.Key(cell.Row, cell.Col, columns);
                if (visited.has(key)) {
                    continue;
                }
                visited.add(key);
                cells.push(cell);
            }
        }
        return { Cells: cells, LargestSize: largest.length, LargestCells: largest };
    }
}
