import { TurnContext } from './TurnContext';
import { ITurnDraft, ITurnFeature } from './TurnFeature';
import { ITurnStep } from './TurnResult';
import { BlastFeature } from './features/BlastFeature';
import { MovesFeature } from './features/MovesFeature';
import { RefillFeature } from './features/RefillFeature';

/**
 * Конвейер хода: набор фич в порядке применения и общий список шагов.
 *
 * «Голова» лишь описывает замысел (`ITurnDraft`), поэтому очки, ход, цепочки,
 * падение и дозаполнение не размазаны по стратегиям режимов.
 */
export class TurnPipeline {
    constructor(private _features: ITurnFeature[]) {}

    /** Конвейер стандартного хода: взрыв, списание хода, затем падение и дозаполнение. */
    public static Default(): TurnPipeline {
        return new TurnPipeline([new BlastFeature(), new MovesFeature(), new RefillFeature()]);
    }

    public Run(context: TurnContext, draft: ITurnDraft): ITurnStep[] {
        this._features.forEach((feature) => feature.Apply(context, draft));
        return draft.Steps;
    }
}
