import { AnimationUtil } from '../../ui/AnimationUtil';
import { TileAnimator } from '../TileAnimator';
import { ITileAnimation, ITileAnimationParams } from './ITileAnimation';

export interface IShakeAnimationParams extends ITileAnimationParams {
    duration: number;
    /** Амплитуда дрожания в пикселях. */
    offset: number;
}

/** Недоступный ход: тайл дрожит на месте и возвращается в исходную точку. */
export class ShakeAnimation implements ITileAnimation<IShakeAnimationParams> {
    public static readonly NAME: string = 'shake';

    public readonly Name: string = ShakeAnimation.NAME;

    public Play(animator: TileAnimator, params: IShakeAnimationParams): Promise<void> {
        return animator.PlayTween(() => AnimationUtil.Shake(animator.Node, params.offset, params.duration));
    }
}
