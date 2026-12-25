import { Board } from '../Board';
import { Cell, ICell } from '../Cell';

// См. docs/features/blast.md#blast-field-rules
export class BlastFieldRules {
    public static FindGroup(board: Board, row: number, col: number): ICell[] {
        const start = board.GetCell(row, col);
        if (!start || !Cell.CanHoldTile(start) || !start.Tile || !start.Tile.IsMatchable) {
            return [];
        }
        const type = start.Tile.Type;
        const visited = new Set<number>();
        const result: ICell[] = [];
        const queue: ICell[] = [start];
        let head = 0;
        while (head < queue.length) {
            const cell = queue[head++];
            const key = Cell.Key(cell.Row, cell.Col, board.Columns);
            if (visited.has(key) || !cell.Tile || !cell.Tile.IsMatchable || cell.Tile.Type !== type) {
                continue;
            }
            visited.add(key);
            result.push(cell);
            BlastFieldRules.pushNeighbour(board, queue, visited, cell.Row - 1, cell.Col);
            BlastFieldRules.pushNeighbour(board, queue, visited, cell.Row + 1, cell.Col);
            BlastFieldRules.pushNeighbour(board, queue, visited, cell.Row, cell.Col - 1);
            BlastFieldRules.pushNeighbour(board, queue, visited, cell.Row, cell.Col + 1);
        }
        return result;
    }

    public static HasAvailableMove(board: Board, minGroupSize: number): boolean {
        return BlastFieldRules.HasGroup(board, minGroupSize) || BlastFieldRules.HasClickableSuper(board);
    }

    public static HasClickableSuper(board: Board): boolean {
        for (let row = 0; row < board.Rows; row++) {
            for (let col = 0; col < board.Columns; col++) {
                const cell = board.GetCell(row, col);
                if (cell && Cell.CanHoldTile(cell) && cell.Tile && cell.Tile.IsSuper) {
                    return true;
                }
            }
        }
        return false;
    }

    private static HasGroup(board: Board, minGroupSize: number): boolean {
        for (let row = 0; row < board.Rows; row++) {
            for (let col = 0; col < board.Columns; col++) {
                const cell = board.GetCell(row, col);
                if (!cell || !cell.Tile || !cell.Tile.IsMatchable) {
                    continue;
                }
                if (BlastFieldRules.FindGroup(board, row, col).length >= minGroupSize) {
                    return true;
                }
            }
        }
        return false;
    }

    private static pushNeighbour(board: Board, queue: ICell[], visited: Set<number>, row: number, col: number): void {
        const cell = board.GetCell(row, col);
        if (!cell || !Cell.CanHoldTile(cell) || visited.has(Cell.Key(row, col, board.Columns))) {
            return;
        }
        queue.push(cell);
    }
}
