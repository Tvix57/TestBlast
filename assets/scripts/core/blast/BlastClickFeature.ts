import { Cell, ICell } from '../Cell';
import { EffectArea } from '../turn/EffectArea';
import { TurnContext } from '../turn/TurnContext';
import { ITurnDraft } from '../turn/TurnFeature';
import { TurnOutcome } from '../turn/TurnOutcome';
import { TurnPipeline } from '../turn/TurnPipeline';
import { ITurnOutcome } from '../turn/TurnResult';
import { BlastFieldRules } from './BlastFieldRules';

// См. docs/features/blast.md#blast-click-feature
export class BlastClickFeature {
    constructor(private _context: TurnContext, private _pipeline: TurnPipeline) {}

    public Click(cell: ICell): ITurnOutcome {
        const tile = this._context.Board.GetTile(cell.Row, cell.Col);
        if (!tile) {
            return TurnOutcome.Rejected();
        }

        const center = Cell.Create(cell.Row, cell.Col);
        let primary: ICell[] = [];
        let groupSize = 0;
        let perTile = this._context.TurnRules.Score.perTile;

        if (tile.IsSuper) {
            const effect = this._context.Rules.GetSuperEffect(tile.Type);
            if (!effect) {
                return TurnOutcome.Rejected();
            }
            primary = EffectArea.Collect(this._context.Board, effect.shape, effect.radius, center);
            perTile = effect.scorePerTile;
        } else {
            primary = BlastFieldRules.FindGroup(this._context.Board, cell.Row, cell.Col);
            if (primary.length < this._context.MinGroupSize) {
                return TurnOutcome.Rejected();
            }
            groupSize = primary.length;
        }

        const draft: ITurnDraft = {
            Primary: primary,
            GroupSize: groupSize,
            PerTile: perTile,
            SpawnCell: center,
            CostsMove: true,
            Steps: []
        };
        const steps = this._pipeline.Run(this._context, draft);
        this._context.Hooks.ResolveTurnEnd(steps);
        return TurnOutcome.Accepted(steps);
    }
}
