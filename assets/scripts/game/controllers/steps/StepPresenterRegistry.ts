import { TurnStepType } from '../../../core/turn/TurnStepType';
import { BlastStepPresenter } from './BlastStepPresenter';
import { DropTilesStepPresenter } from './DropTilesStepPresenter';
import { ITurnStepPresenter } from './ITurnStepPresenter';
import { RefillStepPresenter } from './RefillStepPresenter';
import { ShuffleStepPresenter } from './ShuffleStepPresenter';
import { SwapStepPresenter } from './SwapStepPresenter';

// См. docs/architecture/game/turn-presentation.md#step-presenter-registry
export class StepPresenterRegistry {
    private _presenters: Map<TurnStepType, ITurnStepPresenter> = new Map();

    public static Default(): StepPresenterRegistry {
        return new StepPresenterRegistry()
            .Register(TurnStepType.Blast, new BlastStepPresenter())
            .Register(TurnStepType.DropTiles, new DropTilesStepPresenter())
            .Register(TurnStepType.Refill, new RefillStepPresenter())
            .Register(TurnStepType.Shuffle, new ShuffleStepPresenter())
            .Register(TurnStepType.Swap, new SwapStepPresenter());
    }

    public Register(type: TurnStepType, presenter: ITurnStepPresenter): StepPresenterRegistry {
        this._presenters.set(type, presenter);
        return this;
    }

    public Resolve(type: TurnStepType): ITurnStepPresenter | null {
        return this._presenters.get(type) || null;
    }
}
