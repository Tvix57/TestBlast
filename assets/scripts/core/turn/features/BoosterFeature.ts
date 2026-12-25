import { BoosterTargeting, BoosterType } from '../../BoosterRules';
import { Cell, ICell } from '../../Cell';
import { IBoosterConfig } from '../../Config';
import { SpawnShape } from '../../SpawnShape';
import { EffectArea } from '../EffectArea';
import { MovesFeature } from './MovesFeature';
import { TurnContext } from '../TurnContext';
import { ITurnDraft } from '../TurnFeature';
import { ISwapMatchRule } from '../SwapMatchRule';
import { TurnOutcome } from '../TurnOutcome';
import { TurnPipeline } from '../TurnPipeline';
import { ISwapStep, ITurnOutcome, ITurnStep } from '../TurnResult';
import { TurnStepType } from '../TurnStepType';

// См. docs/architecture/core/turn/features.md#booster-feature
export class BoosterFeature {
    constructor(
        private _context: TurnContext,
        private _pipeline: TurnPipeline,
        private _rule: ISwapMatchRule
    ) {}


    public Use(type: BoosterType, cells: ICell[]): ITurnOutcome {
        const booster = this._context.Rules.GetBooster(type);
        if (!booster || !cells || cells.length === 0) {
            return TurnOutcome.Rejected();
        }
        return booster.targeting === BoosterTargeting.Pair
            ? this.usePair(booster, cells)
            : this.useCell(booster, cells);
    }

    private usePair(booster: IBoosterConfig, cells: ICell[]): ITurnOutcome {
        if (!this.canUsePair(cells)) {
            return TurnOutcome.Rejected();
        }
        if (!this._context.Boosters.TrySpend(booster.type)) {
            return TurnOutcome.Rejected();
        }

        const first = cells[0];
        const second = cells[1];
        this._context.Board.Swap(first, second);
        const steps: ITurnStep[] = [{
            Type: TurnStepType.Swap,
            First: first,
            Second: second
        } as ISwapStep];

        const matched = this._rule.Collect(first, second);
        if (matched.LargestSize < this._context.MinGroupSize) {
            MovesFeature.Spend(this._context, booster.usesMove);
            this._context.Hooks.CheckEndGame();
            return TurnOutcome.Accepted(steps);
        }
        const spawnCell = this._context.Spawner.ResolveSpawnCell(matched.LargestCells, matched.SpawnPreference);
        this.run(
            steps,
            matched.Cells,
            matched.LargestSize,
            this._context.TurnRules.Score.perTile,
            spawnCell,
            booster.usesMove,
            matched.Shape
        );
        return this.finish(steps);
    }

    private canUsePair(cells: ICell[]): boolean {
        if (cells.length < 2) {
            return false;
        }
        const first = cells[0];
        const second = cells[1];
        if (Cell.Same(first, second)) {
            return false;
        }
        return !!this._context.Board.GetTile(first.Row, first.Col)
            && !!this._context.Board.GetTile(second.Row, second.Col);
    }

    private useCell(booster: IBoosterConfig, cells: ICell[]): ITurnOutcome {
        const center = cells[0];
        if (!this._context.Board.GetTile(center.Row, center.Col)) {
            return TurnOutcome.Rejected();
        }
        const effect = booster.effect;
        if (!effect) {
            return TurnOutcome.Rejected();
        }
        if (!this._context.Boosters.TrySpend(booster.type)) {
            return TurnOutcome.Rejected();
        }

        const primary = EffectArea.Collect(this._context.Board, effect.shape, effect.radius, center);
        const steps: ITurnStep[] = [];
        this.run(steps, primary, 0, effect.scorePerTile, center, booster.usesMove);
        return this.finish(steps);
    }

    private finish(steps: ITurnStep[]): ITurnOutcome {
        this._rule.Continue(steps);
        this._context.Hooks.ResolveTurnEnd(steps);
        return TurnOutcome.Accepted(steps);
    }

    private run(
        steps: ITurnStep[],
        primary: ICell[],
        groupSize: number,
        perTile: number,
        spawnCell: ICell,
        costsMove: boolean,
        shape: SpawnShape = SpawnShape.Group
    ): ITurnStep[] {
        const draft: ITurnDraft = {
            Primary: primary,
            GroupSize: groupSize,
            PerTile: perTile,
            SpawnCell: spawnCell,
            Shape: shape,
            CostsMove: costsMove,
            Steps: steps
        };
        return this._pipeline.Run(this._context, draft);
    }
}
