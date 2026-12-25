// См. docs/architecture/core/model.md#TileType
export enum TileType {
    Blue = 'blue',
    Red = 'red',
    Green = 'green',
    Yellow = 'yellow',
    Purple = 'purple',
    Bomb = 'bomb',
    BombMax = 'bomb_max',
    HorizontalBlast = 'horizontal_blast',
    VerticalBlast = 'vertical_blast'
}

// См. docs/architecture/core/model.md#COLOR_TILE_TYPES
export const COLOR_TILE_TYPES: TileType[] = [
    TileType.Blue,
    TileType.Red,
    TileType.Green,
    TileType.Yellow,
    TileType.Purple
];

// См. docs/architecture/core/model.md#SUPER_TILE_TYPES
export const SUPER_TILE_TYPES: TileType[] = [
    TileType.Bomb,
    TileType.BombMax,
    TileType.HorizontalBlast,
    TileType.VerticalBlast
];

// См. docs/architecture/core/model.md#tile
export class Tile {
    public readonly Id: number;
    public readonly Type: TileType;

    constructor(id: number, type: TileType) {
        this.Id = id;
        this.Type = type;
    }

    public get IsSuper(): boolean {
        return SUPER_TILE_TYPES.indexOf(this.Type) !== -1;
    }

    public get IsMatchable(): boolean {
        return !this.IsSuper;
    }
}
