import { IBlastAnimationConfig, ITilesAnimationConfig } from '../../../core/Config';
import { ITurnStep } from '../../../core/turn/TurnResult';
import { TileStage } from '../TileStage';

// См. docs/architecture/game/turn-presentation.md#IStepsAnimationConfig
export interface IStepsAnimationConfig {
    readonly tiles: ITilesAnimationConfig;
    readonly blast: IBlastAnimationConfig;
}

// См. docs/architecture/game/turn-presentation.md#IStepScene
export interface IStepScene {
    readonly Tiles: TileStage;
    readonly Animation: IStepsAnimationConfig;
    readonly Epoch: number;
}

// См. docs/architecture/game/turn-presentation.md#ITurnStepPresenter
export interface ITurnStepPresenter {
    Present(step: ITurnStep, scene: IStepScene): Promise<void>;
}
