import { Board } from '../Board';
import { Cell, ICell } from '../Cell';
import { EffectFactory } from '../effects/BoardEffect';

// См. docs/architecture/core/model.md#effect-area
export class EffectArea {
    public static Expand(board: Board, shape: string, radius: number, center: ICell): ICell[] {
        return EffectFactory.Create(shape).GetCells(board, center, radius);
    }

    public static Collect(board: Board, shape: string, radius: number, center: ICell): ICell[] {
        const visited = new Set<number>();
        const cells: ICell[] = [];
        EffectArea.Expand(board, shape, radius, center).forEach((cell) => {
            const key = Cell.Key(cell.Row, cell.Col, board.Columns);
            if (visited.has(key) || !board.GetTile(cell.Row, cell.Col)) {
                return;
            }
            visited.add(key);
            cells.push(cell);
        });
        const centerKey = Cell.Key(center.Row, center.Col, board.Columns);
        if (!visited.has(centerKey) && board.GetTile(center.Row, center.Col)) {
            cells.push(center);
        }
        return cells;
    }
}
