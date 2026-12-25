import { TurnContext } from '../TurnContext';
import { ITurnDraft, ITurnFeature } from '../TurnFeature';

// См. docs/architecture/core/turn/features.md#moves-feature
export class MovesFeature implements ITurnFeature {
    public Apply(context: TurnContext, draft: ITurnDraft): void {
        MovesFeature.Spend(context, draft.CostsMove);
    }

    public static Spend(context: TurnContext, costsMove: boolean): void {
        if (!costsMove) {
            return;
        }
        context.Moves.Spend();
    }
}
