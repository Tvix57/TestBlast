import { ActionEpoch } from '../../../core/state/ActionEpoch';
import { TileStage } from '../TileStage';
import { IStepScene, IStepsAnimationConfig } from './ITurnStepPresenter';

// См. docs/architecture/game/turn-presentation.md#step-scene
export class StepScene implements IStepScene {
    public Tiles: TileStage;
    public Animation: IStepsAnimationConfig;

    private readonly _epoch: ActionEpoch;

    constructor(tiles: TileStage, animation: IStepsAnimationConfig, epoch: ActionEpoch = new ActionEpoch()) {
        this.Tiles = tiles;
        this.Animation = animation;
        this._epoch = epoch;
    }

    public get Epoch(): number {
        return this._epoch.Current;
    }

    public Begin(): number {
        return this._epoch.NextEpoch();
    }

    public IsCurrent(token: number): boolean {
        return this._epoch.IsCurrent(token);
    }
}
