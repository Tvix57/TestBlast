import { Cell, ICell } from './Cell';

// См. docs/architecture/core/model.md#SpawnShape
export enum SpawnShape {
    Any = 'any',
    Group = 'group',
    Row = 'row',
    Column = 'column',
    Cross = 'cross'
}

// См. docs/architecture/core/model.md#spawn-shape
export class SpawnShapes {
    public static All(): SpawnShape[] {
        return [SpawnShape.Any, SpawnShape.Group, SpawnShape.Row, SpawnShape.Column, SpawnShape.Cross];
    }

    public static FromRuns(runs: ICell[][]): SpawnShape {
        const lines = (runs || []).filter((run) => !!run && run.length > 1);
        const hasRow = lines.some((run) => SpawnShapes.IsRow(run));
        const hasColumn = lines.some((run) => SpawnShapes.IsColumn(run));
        if (hasRow && hasColumn && !!SpawnShapes.Intersection(lines)) {
            return SpawnShape.Cross;
        }
        if (hasRow) {
            return SpawnShape.Row;
        }
        if (hasColumn) {
            return SpawnShape.Column;
        }
        return SpawnShape.Group;
    }

    public static IsRow(run: ICell[]): boolean {
        const cells = run || [];
        return cells.length > 0 && cells.every((cell) => cell.Row === cells[0].Row);
    }

    public static IsColumn(run: ICell[]): boolean {
        const cells = run || [];
        return cells.length > 0 && cells.every((cell) => cell.Col === cells[0].Col);
    }

    public static Intersection(runs: ICell[][]): ICell {
        const lines = runs || [];
        const columns = lines.filter((run) => SpawnShapes.IsColumn(run) && !SpawnShapes.IsRow(run));
        for (let index = 0; index < lines.length; index++) {
            const row = lines[index];
            if (!SpawnShapes.IsRow(row) || SpawnShapes.IsColumn(row)) {
                continue;
            }
            for (let other = 0; other < columns.length; other++) {
                const shared = row.filter((cell) => columns[other].some((item) => Cell.Same(item, cell)))[0];
                if (shared) {
                    return shared;
                }
            }
        }
        return null;
    }
}
