import { TurnContext } from '../TurnContext';
import { ITurnDraft, ITurnFeature } from '../TurnFeature';
import { IDropTilesStep, IRefillStep } from '../TurnResult';
import { TurnStepType } from '../TurnStepType';

// См. docs/architecture/core/turn/features.md#refill-feature
export class RefillFeature implements ITurnFeature {
    public Apply(context: TurnContext, draft: ITurnDraft): void {
        draft.Steps.push({
            Type: TurnStepType.DropTiles,
            Moves: context.Board.DropTiles()
        } as IDropTilesStep);
        draft.Steps.push({
            Type: TurnStepType.Refill,
            Spawns: context.Board.Refill()
        } as IRefillStep);
    }
}
