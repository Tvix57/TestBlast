import { ScoreCalculator } from '../../ScoreCalculator';
import { ChainFeature } from './ChainFeature';
import { TurnContext } from '../TurnContext';
import { ITurnDraft, ITurnFeature } from '../TurnFeature';
import { IBlastStep } from '../TurnResult';
import { TurnStepType } from '../TurnStepType';

// См. docs/architecture/core/turn/features.md#blast-feature
export class BlastFeature implements ITurnFeature {
    constructor(private _chain: ChainFeature = new ChainFeature()) {}

    public Apply(context: TurnContext, draft: ITurnDraft): void {
        const chain = this._chain.Resolve(context, draft.Primary);
        const spawnType = context.Spawner.PickType(draft.GroupSize, draft.Shape);
        const points = ScoreCalculator.Calculate(context.TurnRules.Score, {
            removed: chain.Ordered.length,
            groupSize: draft.GroupSize,
            hasSuperSpawn: spawnType !== null,
            perTile: draft.PerTile
        });
        chain.Ordered.forEach((cell) => context.Board.SetTile(cell.Row, cell.Col, null));
        const spawned = context.Spawner.Spawn(draft.SpawnCell.Row, draft.SpawnCell.Col, spawnType);
        context.Score.Add(points);
        draft.Steps.push({
            Type: TurnStepType.Blast,
            Primary: draft.Primary,
            Chain: chain.Chain,
            Points: points,
            Spawned: spawned
        } as IBlastStep);
    }
}
