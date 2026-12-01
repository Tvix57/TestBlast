import { Board } from '../Board';
import { BoosterInventory } from '../BoosterInventory';
import { BoosterRules } from '../BoosterRules';
import { Cell, ICell } from '../Cell';
import { EffectFactory } from '../effects/BoardEffect';
import { REJECTED_OUTCOME } from '../InstructionTypes';
import { MovesCounter } from '../MovesCounter';
import { IRandom } from '../Random';
import { ScoreCalculator } from '../ScoreCalculator';
import { ScoreCounter } from '../ScoreCounter';
import { SuperTileSpawner } from '../SuperTileSpawner';
import { ITurnHooks } from './TurnHooks';
import { ITurnRules } from './TurnRules';
import {
    IBlastStep, IDropTilesStep, IRefillStep, IShuffleStep, ITurnOutcome, ITurnStep
} from './TurnResult';
import { TurnResolver } from './TurnResolver';
import { TurnStepType } from './TurnStepType';

/** Параметры взрыва: размер исходной группы, цена клетки и клетка появления супер-тайла. */
export interface IBlastOptions {
    groupSize: number;
    perTile: number;
    spawnCell: ICell;
}

interface IChainResult {
    Ordered: ICell[];
    Chain: ICell[];
}

/**
 * Общий конвейер хода: цепочка супер-тайлов, очки, удаление клеток, падение и рефилл.
 *
 * Наследники задают только «голову» хода — валидацию входа и клетки, которые снимаются
 * первыми. Конвейер один на все режимы, поэтому формулы очков, спавн супер-тайлов
 * и перемешивание не дублируются между режимами.
 */
export abstract class TurnFlow extends TurnResolver {
    protected _spawner: SuperTileSpawner;

    constructor(
        protected _board: Board,
        protected _turnRules: ITurnRules,
        protected _rules: BoosterRules,
        protected _score: ScoreCounter,
        protected _moves: MovesCounter,
        protected _boosters: BoosterInventory,
        protected _hooks: ITurnHooks,
        protected _random: IRandom
    ) {
        super();
        this._spawner = new SuperTileSpawner(this._board, this._rules, this._random);
    }

    protected get minGroupSize(): number {
        return this._turnRules.MinGroupSize;
    }

    protected applyBlast(steps: ITurnStep[], primary: ICell[], options: IBlastOptions): IBlastStep {
        const chain = this.resolveChain(primary);
        const spawnType = this._spawner.PickType(options.groupSize);
        const points = ScoreCalculator.Calculate(this._turnRules.Score, {
            removed: chain.Ordered.length,
            groupSize: options.groupSize,
            hasSuperSpawn: spawnType !== null,
            perTile: options.perTile
        });
        this.removeCells(chain.Ordered);
        const spawned = this._spawner.Spawn(options.spawnCell.Row, options.spawnCell.Col, spawnType);
        this._score.Add(points);
        const step: IBlastStep = {
            Type: TurnStepType.Blast,
            Primary: primary,
            Chain: chain.Chain,
            Points: points,
            Spawned: spawned
        };
        steps.push(step);
        return step;
    }

    protected removeCells(cells: ICell[]): void {
        cells.forEach((cell) => this._board.SetTile(cell.Row, cell.Col, null));
    }

    /** Клетки области эффекта вокруг центра: общая операция бустеров и супер-тайлов. */
    protected collectCells(shape: string, radius: number, center: ICell): ICell[] {
        const effectCells = EffectFactory.Create(shape).GetCells(this._board, center, radius);
        const visited = new Set<number>();
        const result: ICell[] = [];
        effectCells.forEach((cell) => {
            const key = Cell.Key(cell.Row, cell.Col, this._board.Columns);
            if (visited.has(key) || !this._board.GetTile(cell.Row, cell.Col)) {
                return;
            }
            visited.add(key);
            result.push(cell);
        });
        const centerKey = Cell.Key(center.Row, center.Col, this._board.Columns);
        if (!visited.has(centerKey) && this._board.GetTile(center.Row, center.Col)) {
            result.push(center);
        }
        return result;
    }

    /** Порядок удаления: сначала заявленные клетки, затем сработавшие от них супер-тайлы. */
    protected resolveChain(seeds: ICell[]): IChainResult {
        const ordered: ICell[] = [];
        const visited = new Set<number>();
        const fromEffect = new Set<number>();
        const seedKeys = new Set<number>();
        const keyOf = (cell: ICell): number => Cell.Key(cell.Row, cell.Col, this._board.Columns);
        seeds.forEach((cell) => seedKeys.add(keyOf(cell)));

        const queue = seeds.slice();
        let head = 0;
        while (head < queue.length) {
            const cell = queue[head++];
            const key = keyOf(cell);
            if (visited.has(key)) {
                continue;
            }
            const tile = this._board.GetTile(cell.Row, cell.Col);
            if (!tile) {
                continue;
            }
            visited.add(key);
            ordered.push(cell);
            if (!tile.IsSuper) {
                continue;
            }
            const effect = this._rules.GetSuperEffect(tile.Type);
            if (!effect) {
                continue;
            }
            EffectFactory.Create(effect.shape).GetCells(this._board, cell, effect.radius).forEach((target) => {
                const targetKey = keyOf(target);
                if (visited.has(targetKey)) {
                    return;
                }
                fromEffect.add(targetKey);
                queue.push(target);
            });
        }

        const chain = ordered.filter((cell) => {
            const key = keyOf(cell);
            return fromEffect.has(key) && !seedKeys.has(key);
        });
        return { Ordered: ordered, Chain: chain };
    }

    protected dropTilesAndRefill(steps: ITurnStep[]): void {
        steps.push({
            Type: TurnStepType.DropTiles,
            Moves: this._board.DropTiles()
        } as IDropTilesStep);
        steps.push({
            Type: TurnStepType.Refill,
            Spawns: this._board.Refill()
        } as IRefillStep);
    }

    /** Перемешивать до первого «играбельного» поля; предикат играбельности задаёт режим. */
    protected shuffleUntilAvailable(isPlayable: () => boolean, steps?: ITurnStep[]): boolean {
        for (let attempt = 0; attempt < this._turnRules.ShuffleAttempts; attempt++) {
            this._board.Shuffle();
            if (!isPlayable()) {
                continue;
            }
            if (steps) {
                steps.push({
                    Type: TurnStepType.Shuffle,
                    Placements: this._board.GetPlacements()
                } as IShuffleStep);
            }
            return true;
        }
        return false;
    }

    protected accepted(steps: ITurnStep[]): ITurnOutcome {
        return { Steps: steps, Accepted: true };
    }

    protected rejected(): ITurnOutcome {
        return REJECTED_OUTCOME;
    }
}
