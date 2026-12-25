import { Board } from './Board';
import { BoosterRules } from './BoosterRules';
import { Cell, ICell } from './Cell';
import { IRandom } from './Random';
import { SpawnShape } from './SpawnShape';
import { ISuperSpawn } from './turn/TurnResult';
import { TileType } from './Tile';

// См. docs/architecture/core/boosters.md#super-tile-spawner
export class SuperTileSpawner {
    constructor(private _board: Board, private _rules: BoosterRules, private _random: IRandom) {}

    public PickType(groupSize: number, shape: SpawnShape = SpawnShape.Group): TileType | null {
        const types = this._rules.GetSpawnTypes(groupSize, shape);
        if (types.length === 0) {
            return null;
        }
        return types[this._random.NextInt(types.length)];
    }

    public Spawn(row: number, col: number, type: TileType | null): ISuperSpawn | null {
        if (!type) {
            return null;
        }
        const tile = this._board.CreateTile(type);
        this._board.SetTile(row, col, tile);
        return { Cell: Cell.Create(row, col), Tile: tile, Type: type };
    }

    public ResolveSpawnCell(largestCells: ICell[], preference: ICell): ICell {
        const cells = largestCells || [];
        if (preference && (cells.length === 0 || cells.some((item) => Cell.Same(item, preference)))) {
            return preference;
        }
        return cells.length > 0 ? cells[0] : null;
    }
}
