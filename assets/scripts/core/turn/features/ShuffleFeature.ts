import { IFieldRules } from '../IFieldRules';
import { TurnContext } from '../TurnContext';
import { IShuffleStep, ITurnStep } from '../TurnResult';
import { TurnStepType } from '../TurnStepType';

// См. docs/architecture/core/turn/features.md#shuffle-feature
export class ShuffleFeature {
    constructor(private _rules: IFieldRules) {}

    public HasAvailableMove(context: TurnContext): boolean {
        return this._rules.HasAvailableMove(context.Board, context.MinGroupSize);
    }

    public TryShuffle(context: TurnContext, steps: ITurnStep[]): boolean {
        return this.shuffleUntilAvailable(context, steps);
    }

    public EnsureStart(context: TurnContext): void {
        if (this.HasAvailableMove(context)) {
            return;
        }
        this.shuffleUntilAvailable(context, null);
    }

    private shuffleUntilAvailable(context: TurnContext, steps: ITurnStep[] | null): boolean {
        for (let attempt = 0; attempt < context.TurnRules.ShuffleAttempts; attempt++) {
            context.Board.Shuffle();
            if (!this.HasAvailableMove(context)) {
                continue;
            }
            if (steps) {
                steps.push({
                    Type: TurnStepType.Shuffle,
                    Placements: context.Board.GetPlacements()
                } as IShuffleStep);
            }
            return true;
        }
        return false;
    }
}
