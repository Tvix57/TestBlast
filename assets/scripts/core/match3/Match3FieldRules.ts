import { Board } from '../Board';
import { Cell, ICell } from '../Cell';
import { Tile, TileType } from '../Tile';

// См. docs/features/match3.md#match3-field-rules
export class Match3FieldRules {
    public static FindRuns(board: Board, minSize: number): ICell[][] {
        const runs: ICell[][] = [];
        const size = Match3FieldRules.normalizeRunSize(minSize);
        for (let row = 0; row < board.Rows; row++) {
            Match3FieldRules.scanLine(runs, size, Match3FieldRules.rowLine(board, row));
        }
        for (let col = 0; col < board.Columns; col++) {
            Match3FieldRules.scanLine(runs, size, Match3FieldRules.columnLine(board, col));
        }
        return runs;
    }

    public static WouldFormRun(board: Board, row: number, col: number, type: TileType, minSize: number): boolean {
        if (!type) {
            return false;
        }
        const size = Match3FieldRules.normalizeRunSize(minSize);
        return Match3FieldRules.countRun(board, row, col, 0, 1, type) >= size
            || Match3FieldRules.countRun(board, row, col, 1, 0, type) >= size;
    }

    public static HasPossibleSwap(board: Board, minSize: number): boolean {
        return Match3FieldRules.FindPossibleSwap(board, minSize).length > 0;
    }

    public static HasAvailableMove(board: Board, minGroupSize: number): boolean {
        return Match3FieldRules.HasPossibleSwap(board, minGroupSize);
    }

    private static FindPossibleSwap(board: Board, minSize: number): ICell[] {
        const size = Match3FieldRules.normalizeRunSize(minSize);
        for (let row = 0; row < board.Rows; row++) {
            for (let col = 0; col < board.Columns; col++) {
                if (Match3FieldRules.swapGivesMatch(board, row, col, row, col + 1, size)) {
                    return [board.GetCell(row, col), board.GetCell(row, col + 1)];
                }
                if (Match3FieldRules.swapGivesMatch(board, row, col, row + 1, col, size)) {
                    return [board.GetCell(row, col), board.GetCell(row + 1, col)];
                }
            }
        }
        return [];
    }

    private static rowLine(board: Board, row: number): ICell[] {
        const line: ICell[] = [];
        for (let col = 0; col < board.Columns; col++) {
            line.push(board.GetCell(row, col));
        }
        return line;
    }

    private static columnLine(board: Board, col: number): ICell[] {
        const line: ICell[] = [];
        for (let row = 0; row < board.Rows; row++) {
            line.push(board.GetCell(row, col));
        }
        return line;
    }

    private static normalizeRunSize(minSize: number): number {
        return Math.max(2, Math.floor(minSize) || 0);
    }

    private static matchableTile(cell: ICell): Tile {
        if (!cell || !Cell.CanHoldTile(cell) || !cell.Tile || !cell.Tile.IsMatchable) {
            return null;
        }
        return cell.Tile;
    }

    private static scanLine(runs: ICell[][], minSize: number, line: ICell[]): void {
        let run: ICell[] = [];
        let type: TileType = null;
        line.forEach((cell) => {
            const tile = Match3FieldRules.matchableTile(cell);
            if (tile && tile.Type === type) {
                run.push(cell);
                return;
            }
            Match3FieldRules.pushRun(runs, run, minSize);
            type = tile ? tile.Type : null;
            if (tile) {
                run.push(cell);
            }
        });
        Match3FieldRules.pushRun(runs, run, minSize);
    }

    private static pushRun(runs: ICell[][], run: ICell[], minSize: number): void {
        if (run.length >= minSize) {
            runs.push(run.slice());
        }
        run.length = 0;
    }

    private static countRun(
        board: Board, row: number, col: number, rowStep: number, colStep: number, type: TileType
    ): number {
        let count = 1;
        let delta = 1;
        while (Match3FieldRules.sameTypeAt(board, row + rowStep * delta, col + colStep * delta, type)) {
            count++;
            delta++;
        }
        delta = 1;
        while (Match3FieldRules.sameTypeAt(board, row - rowStep * delta, col - colStep * delta, type)) {
            count++;
            delta++;
        }
        return count;
    }

    private static sameTypeAt(board: Board, row: number, col: number, type: TileType): boolean {
        const tile = Match3FieldRules.matchableTile(board.GetCell(row, col));
        return !!tile && tile.Type === type;
    }

    private static hasRunThrough(board: Board, row: number, col: number, minSize: number): boolean {
        const tile = Match3FieldRules.matchableTile(board.GetCell(row, col));
        return !!tile && Match3FieldRules.WouldFormRun(board, row, col, tile.Type, minSize);
    }

    private static swapGivesMatch(
        board: Board, rowA: number, colA: number, rowB: number, colB: number, minSize: number
    ): boolean {
        const first = board.GetCell(rowA, colA);
        const second = board.GetCell(rowB, colB);
        if (!first || !second || !first.Tile || !second.Tile) {
            return false;
        }
        if (!Cell.CanHoldTile(first) || !Cell.CanHoldTile(second)) {
            return false;
        }
        if (first.Tile.Type === second.Tile.Type) {
            return false;
        }
        const moved = first.Tile;
        const placed = second.Tile;
        first.Tile = placed;
        second.Tile = moved;
        const found = Match3FieldRules.hasRunThrough(board, rowA, colA, minSize)
            || Match3FieldRules.hasRunThrough(board, rowB, colB, minSize);
        first.Tile = moved;
        second.Tile = placed;
        return found;
    }
}
