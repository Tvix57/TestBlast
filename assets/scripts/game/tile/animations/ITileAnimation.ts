import { TileAnimator } from '../TileAnimator';

// См. docs/architecture/game/tile-and-ui.md#ITileAnimationParams
export interface ITileAnimationParams {
}

// См. docs/architecture/game/tile-and-ui.md#ITileAnimation
export interface ITileAnimation<T extends ITileAnimationParams = ITileAnimationParams> {
    readonly Name: string;
    Play(animator: TileAnimator, params: T): Promise<void>;
}
