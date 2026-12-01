import { BoosterTargeting, BoosterType } from '../BoosterRules';
import { Cell, ICell } from '../Cell';
import { IBoosterConfig } from '../Config';
import { TurnFlow } from '../turn/TurnFlow';
import { ISwapStep, ITurnOutcome, ITurnStep } from '../turn/TurnResult';
import { TurnStepType } from '../turn/TurnStepType';

interface IMatchResult {
    Cells: ICell[];
    LargestSize: number;
    LargestCells: ICell[];
}

/**
 * Стратегия хода blast: клик по группе (flood-fill), супер-тайлы и бустеры.
 *
 * Своё здесь только «голова» хода — валидация клика/бустера и клетки, которые
 * снимаются первыми. Очки, цепочки супер-тайлов, падение и рефилл выполняет
 * общий `TurnFlow`, поэтому match-3 переиспользует тот же конвейер.
 */
export class BlastTurnResolver extends TurnFlow {
    protected Click(cell: ICell): ITurnOutcome {
        const tile = this._board.GetTile(cell.Row, cell.Col);
        if (!tile) {
            return this.rejected();
        }

        const center = Cell.Create(cell.Row, cell.Col);
        let primary: ICell[] = [];
        let groupSize = 0;
        let perTile = this._turnRules.Score.perTile;

        if (tile.IsSuper) {
            const effect = this._rules.GetSuperEffect(tile.Type);
            if (!effect) {
                return this.rejected();
            }
            primary = this.collectCells(effect.shape, effect.radius, center);
            perTile = effect.scorePerTile;
        } else {
            primary = this._board.FindGroup(cell.Row, cell.Col);
            if (primary.length < this.minGroupSize) {
                return this.rejected();
            }
            groupSize = primary.length;
        }

        const steps: ITurnStep[] = [];
        this.applyBlast(steps, primary, { groupSize: groupSize, perTile: perTile, spawnCell: center });
        this._moves.Spend();
        this.dropTilesAndRefill(steps);
        this._hooks.ResolveTurnEnd(steps);
        return this.accepted(steps);
    }

    protected UseBooster(type: BoosterType, cells: ICell[]): ITurnOutcome {
        const booster = this._rules.GetBooster(type);
        if (!booster || !cells || cells.length === 0) {
            return this.rejected();
        }
        if (booster.targeting === BoosterTargeting.Pair) {
            return this.usePairBooster(booster, cells);
        }
        return this.useCellBooster(booster, cells);
    }

    public TryShuffle(steps: ITurnStep[]): boolean {
        return this.shuffleUntilAvailable(() => this.HasAvailableMove(), steps);
    }

    /** Гарантировать доступный ход на старте матча (без шагов для вида). */
    public EnsureStart(): void {
        if (this.HasAvailableMove()) {
            return;
        }
        this.shuffleUntilAvailable(() => this.HasAvailableMove());
    }

    public HasAvailableMove(): boolean {
        return this._board.HasAvailableMove(this.minGroupSize);
    }

    private usePairBooster(booster: IBoosterConfig, cells: ICell[]): ITurnOutcome {
        if (cells.length < 2) {
            return this.rejected();
        }
        const first = cells[0];
        const second = cells[1];
        if (Cell.Same(first, second)) {
            return this.rejected();
        }
        const firstTile = this._board.GetTile(first.Row, first.Col);
        const secondTile = this._board.GetTile(second.Row, second.Col);
        if (!firstTile || !secondTile) {
            return this.rejected();
        }
        if (!this._boosters.TrySpend(booster.type)) {
            return this.rejected();
        }

        this._board.Swap(first, second);
        const steps: ITurnStep[] = [{
            Type: TurnStepType.Swap,
            First: first,
            Second: second
        } as ISwapStep];
        if (booster.usesMove) {
            this._moves.Spend();
        }

        const matched = this.collectSwapGroups(first, second);
        if (matched.LargestSize >= this.minGroupSize) {
            const spawnCell = this._spawner.ResolveSpawnCell(matched.LargestCells, second);
            this.applyBlast(steps, matched.Cells, {
                groupSize: matched.LargestSize,
                perTile: this._turnRules.Score.perTile,
                spawnCell: spawnCell
            });
            this.dropTilesAndRefill(steps);
            this._hooks.ResolveTurnEnd(steps);
            return this.accepted(steps);
        }
        this._hooks.CheckEndGame();
        return this.accepted(steps);
    }

    private useCellBooster(booster: IBoosterConfig, cells: ICell[]): ITurnOutcome {
        const center = cells[0];
        if (!this._board.GetTile(center.Row, center.Col)) {
            return this.rejected();
        }
        const effect = booster.effect;
        if (!effect) {
            return this.rejected();
        }
        if (!this._boosters.TrySpend(booster.type)) {
            return this.rejected();
        }

        const primary = this.collectCells(effect.shape, effect.radius, center);
        const steps: ITurnStep[] = [];
        this.applyBlast(steps, primary, { groupSize: 0, perTile: effect.scorePerTile, spawnCell: center });
        if (booster.usesMove) {
            this._moves.Spend();
        }
        this.dropTilesAndRefill(steps);
        this._hooks.ResolveTurnEnd(steps);
        return this.accepted(steps);
    }

    private collectSwapGroups(first: ICell, second: ICell): IMatchResult {
        const visited = new Set<number>();
        const cells: ICell[] = [];
        let largestSize = 0;
        let largestCells: ICell[] = [];
        [first, second].forEach((cell) => {
            const group = this._board.FindGroup(cell.Row, cell.Col);
            if (group.length < this.minGroupSize) {
                return;
            }
            if (group.length > largestSize) {
                largestSize = group.length;
                largestCells = group;
            }
            group.forEach((matched) => {
                const key = Cell.Key(matched.Row, matched.Col, this._board.Columns);
                if (visited.has(key)) {
                    return;
                }
                visited.add(key);
                cells.push(matched);
            });
        });
        return { Cells: cells, LargestSize: largestSize, LargestCells: largestCells };
    }
}
