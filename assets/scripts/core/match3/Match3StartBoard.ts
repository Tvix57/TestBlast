import { Board } from '../Board';
import { Tile } from '../Tile';
import { TurnContext } from '../turn/TurnContext';
import { Match3FieldRules } from './Match3FieldRules';

// См. docs/features/match3.md#match3-start-board
export class Match3StartBoard {
    public static readonly MAX_TILE_TRIES: number = 24;

    public static readonly MAX_BOARDS: number = 50;

    constructor(private _context: TurnContext) {}

    public Ensure(): void {
        const board = this._context.Board;
        for (let attempt = 0; attempt < Match3StartBoard.MAX_BOARDS; attempt++) {
            board.Clear();
            this.fill(board);
            if (Match3FieldRules.HasPossibleSwap(board, this._context.MinGroupSize)) {
                return;
            }
        }
    }

    private fill(board: Board): void {
        for (let row = 0; row < board.Rows; row++) {
            for (let col = 0; col < board.Columns; col++) {
                if (!board.IsPlayable(row, col)) {
                    continue;
                }
                board.SetTile(row, col, this.pickTile(board, row, col));
            }
        }
    }

    private pickTile(board: Board, row: number, col: number): Tile {
        let tile = board.CreateRandomTile();
        for (let attempt = 1; attempt < Match3StartBoard.MAX_TILE_TRIES; attempt++) {
            if (!Match3FieldRules.WouldFormRun(board, row, col, tile.Type, this._context.MinGroupSize)) {
                return tile;
            }
            tile = board.CreateRandomTile();
        }
        return tile;
    }
}
