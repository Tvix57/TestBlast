import { TurnContext } from './TurnContext';
import { ITurnDraft, ITurnFeature } from './TurnFeature';
import { ITurnStep } from './TurnResult';
import { BlastFeature } from './features/BlastFeature';
import { MovesFeature } from './features/MovesFeature';
import { RefillFeature } from './features/RefillFeature';

// См. docs/architecture/core/turn/pipeline.md#turn-pipeline
export class TurnPipeline {
    constructor(private _features: ITurnFeature[]) {}

    public static Default(): TurnPipeline {
        return new TurnPipeline([new BlastFeature(), new MovesFeature(), new RefillFeature()]);
    }

    public Run(context: TurnContext, draft: ITurnDraft): ITurnStep[] {
        this._features.forEach((feature) => feature.Apply(context, draft));
        return draft.Steps;
    }
}
