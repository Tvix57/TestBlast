import { ITileMove, ITilePlacement, ITileSpawn } from '../Board';
import { ICell } from '../Cell';
import { GameResult } from '../GameResult';
import { Tile, TileType } from '../Tile';
import { TurnStepType } from './TurnStepType';

// См. docs/architecture/core/turn/pipeline.md#ISuperSpawn
export interface ISuperSpawn {
    Cell: ICell;
    Tile: Tile;
    Type: TileType;
}

// См. docs/architecture/core/turn/pipeline.md#IBlastStep
export interface IBlastStep {
    Type: TurnStepType.Blast;
    Primary: ICell[];
    Chain: ICell[];
    Points: number;
    Spawned: ISuperSpawn | null;
}

// См. docs/architecture/core/turn/pipeline.md#IDropTilesStep
export interface IDropTilesStep {
    Type: TurnStepType.DropTiles;
    Moves: ITileMove[];
}

// См. docs/architecture/core/turn/pipeline.md#IRefillStep
export interface IRefillStep {
    Type: TurnStepType.Refill;
    Spawns: ITileSpawn[];
}

// См. docs/architecture/core/turn/pipeline.md#IShuffleStep
export interface IShuffleStep {
    Type: TurnStepType.Shuffle;
    Placements: ITilePlacement[];
}

// См. docs/architecture/core/turn/pipeline.md#ISwapStep
export interface ISwapStep {
    Type: TurnStepType.Swap;
    First: ICell;
    Second: ICell;
}

// См. docs/architecture/core/turn/pipeline.md#ITurnStep
export type ITurnStep = IBlastStep | IDropTilesStep | IRefillStep | IShuffleStep | ISwapStep;

// См. docs/architecture/core/turn/pipeline.md#ITurnOutcome
export interface ITurnOutcome {
    Steps: ITurnStep[];
    Accepted: boolean;
}

// См. docs/architecture/core/turn/pipeline.md#ITurnResult
export interface ITurnResult extends ITurnOutcome {
    Score: number;
    MovesLeft: number;
    TimeLeft: number;
    Result: GameResult;
}
