import { Board } from '../Board';
import { BoosterInventory } from '../BoosterInventory';
import { BoosterRules } from '../BoosterRules';
import { MovesCounter } from '../MovesCounter';
import { IRandom } from '../Random';
import { ScoreCounter } from '../ScoreCounter';
import { SuperTileSpawner } from '../SuperTileSpawner';
import { ITurnHooks } from './TurnHooks';
import { ITurnRules } from './TurnRules';

/** Части сессии, нужные любому ходу: их готовит `GameSessionBuilder` к третьей фазе. */
export interface ITurnContextParts {
    readonly Board: Board;
    readonly TurnRules: ITurnRules;
    readonly Rules: BoosterRules;
    readonly Score: ScoreCounter;
    readonly Moves: MovesCounter;
    readonly Boosters: BoosterInventory;
    readonly Hooks: ITurnHooks;
    /** Генератор сессии: один на доску и спавнер супер-тайлов. */
    readonly Random: IRandom;
}

/**
 * Контекст хода: неподвижный набор частей сессии, который получают фичи.
 *
 * Собирается один раз при создании стратегии: сам ход живёт в `ITurnDraft`,
 * поэтому контекст не меняется от хода к ходу.
 */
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

    /** Минимальный размер группы: ниже него клик по обычным тайлам отклоняется. */
    public get MinGroupSize(): number {
        return this.TurnRules.MinGroupSize;
    }
}
