import { AnimationUtil } from '../../ui/AnimationUtil';
import { TileAnimator } from '../TileAnimator';
import { ITileAnimation, ITileAnimationParams } from './ITileAnimation';

// См. docs/architecture/game/tile-and-ui.md#IShakeAnimationParams
export interface IShakeAnimationParams extends ITileAnimationParams {
    duration: number;
    offset: number;
}

// См. docs/architecture/game/tile-and-ui.md#tile-animations
export class ShakeAnimation implements ITileAnimation<IShakeAnimationParams> {
    public static readonly NAME: string = 'shake';

    public readonly Name: string = ShakeAnimation.NAME;

    public Play(animator: TileAnimator, params: IShakeAnimationParams): Promise<void> {
        return animator.PlayTween(() => AnimationUtil.Shake(animator.Node, params.offset, params.duration));
    }
}
