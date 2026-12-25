import { Board } from '../Board';
import { BoosterInventory } from '../BoosterInventory';
import { BoosterRules } from '../BoosterRules';
import { MovesCounter } from '../MovesCounter';
import { IRandom } from '../Random';
import { ScoreCounter } from '../ScoreCounter';
import { SuperTileSpawner } from '../SuperTileSpawner';
import { ITurnHooks } from './ITurnHooks';
import { ITurnRules } from './ITurnRules';

// См. docs/architecture/core/turn/pipeline.md#ITurnSetupParts
export interface ITurnSetupParts {
    readonly Board: Board;
    readonly TurnRules: ITurnRules;
    readonly Rules: BoosterRules;
    readonly Score: ScoreCounter;
    readonly Moves: MovesCounter;
    readonly Boosters: BoosterInventory;
    readonly Random: IRandom;
}

// См. docs/architecture/core/turn/pipeline.md#ITurnContextParts
export interface ITurnContextParts extends ITurnSetupParts {
    readonly Hooks: ITurnHooks;
}

// См. docs/architecture/core/turn/pipeline.md#turn-context
export class TurnContext {
    public readonly Board: Board;
    public readonly TurnRules: ITurnRules;
    public readonly Rules: BoosterRules;
    public readonly Score: ScoreCounter;
    public readonly Moves: MovesCounter;
    public readonly Boosters: BoosterInventory;
    public readonly Hooks: ITurnHooks;
    public readonly Spawner: SuperTileSpawner;

    constructor(parts: ITurnContextParts) {
        this.Board = parts.Board;
        this.TurnRules = parts.TurnRules;
        this.Rules = parts.Rules;
        this.Score = parts.Score;
        this.Moves = parts.Moves;
        this.Boosters = parts.Boosters;
        this.Hooks = parts.Hooks;
        this.Spawner = new SuperTileSpawner(parts.Board, parts.Rules, parts.Random);
    }

    public get MinGroupSize(): number {
        return this.TurnRules.MinGroupSize;
    }
}
