import { Cell, ICell } from '../Cell';
import { SpawnShape, SpawnShapes } from '../SpawnShape';
import { MatchGroups } from '../turn/MatchGroups';
import { SwapMatchRuleBase } from '../turn/SwapMatchRuleBase';
import { IMatchResult } from '../turn/SwapMatchRule';
import { TurnContext } from '../turn/TurnContext';
import { ITurnDraft } from '../turn/TurnFeature';
import { TurnPipeline } from '../turn/TurnPipeline';
import { ITurnStep } from '../turn/TurnResult';
import { Match3FieldRules } from './Match3FieldRules';

// См. docs/features/match3.md#match3-cascade
export class Match3Cascade extends SwapMatchRuleBase {
    public static readonly MAX_STEPS: number = 50;

    constructor(private _context: TurnContext, private _pipeline: TurnPipeline) {
        super();
    }

    public Collect(first: ICell, second: ICell): IMatchResult {
        const runs = Match3FieldRules.FindRuns(this._context.Board, this._context.MinGroupSize)
            .filter((run) => run.some((cell) => Cell.Same(cell, first) || Cell.Same(cell, second)));
        return Match3Cascade.Merge(runs, this._context.Board.Columns, second);
    }

    public Run(steps: ITurnStep[], matched: IMatchResult, costsMove: boolean): void {
        this.apply(steps, matched, costsMove);
        this.Continue(steps);
    }

    public Continue(steps: ITurnStep[]): void {
        for (let step = 0; step < Match3Cascade.MAX_STEPS; step++) {
            const runs = Match3FieldRules.FindRuns(this._context.Board, this._context.MinGroupSize);
            if (runs.length === 0) {
                return;
            }
            this.apply(steps, Match3Cascade.Merge(runs, this._context.Board.Columns), false);
        }
    }

    public static Merge(runs: ICell[][], columns: number, preferred: ICell = null): IMatchResult {
        const merged = MatchGroups.Merge(runs, columns);
        const shape = SpawnShapes.FromRuns(runs);
        return {
            Cells: merged.Cells,
            LargestSize: merged.LargestSize,
            LargestCells: merged.LargestCells,
            SpawnPreference: shape === SpawnShape.Cross
                ? SpawnShapes.Intersection(runs) || preferred
                : preferred,
            Shape: shape
        };
    }

    private apply(steps: ITurnStep[], matched: IMatchResult, costsMove: boolean): void {
        if (matched.Cells.length === 0) {
            return;
        }
        const draft: ITurnDraft = {
            Primary: matched.Cells,
            GroupSize: matched.LargestSize,
            PerTile: this._context.TurnRules.Score.perTile,
            SpawnCell: this._context.Spawner.ResolveSpawnCell(
                matched.LargestCells,
                matched.SpawnPreference || matched.LargestCells[0]
            ),
            Shape: matched.Shape,
            CostsMove: costsMove,
            Steps: steps
        };
        this._pipeline.Run(this._context, draft);
    }
}
