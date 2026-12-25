import { TileAnimator } from '../TileAnimator';
import { ITileAnimation, ITileAnimationParams } from './ITileAnimation';

// См. docs/architecture/game/tile-and-ui.md#IBlastAnimationParams
export interface IBlastAnimationParams extends ITileAnimationParams {
    duration: number;
    delay: number;
    scaleUp: number;
    growShare?: number;
    endScale?: number;
    growEasing?: string;
    shrinkEasing?: string;
}

// См. docs/architecture/game/tile-and-ui.md#tile-animations
export class BlastAnimation implements ITileAnimation<IBlastAnimationParams> {
    public static readonly NAME: string = 'blast';
    public static readonly GROW_SHARE: number = 0.35;
    public static readonly END_SCALE: number = 0.05;
    public static readonly PEAK_OPACITY: number = 220;
    public static readonly GROW_EASING: string = 'quadOut';
    public static readonly SHRINK_EASING: string = 'quadIn';

    public readonly Name: string = BlastAnimation.NAME;

    public Play(animator: TileAnimator, params: IBlastAnimationParams): Promise<void> {
        return animator.PlayTween(() => {
            const startScale = animator.Node.scale;
            return cc.tween(animator.Node)
                .delay(params.delay)
                .to(params.duration * (params?.growShare ?? BlastAnimation.GROW_SHARE), {
                    scale: startScale * params.scaleUp,
                    opacity: BlastAnimation.PEAK_OPACITY
                }, { easing: params?.growEasing ?? BlastAnimation.GROW_EASING })
                .to(params.duration * (1 - (params?.growShare ?? BlastAnimation.GROW_SHARE)), {
                    scale: params?.endScale ?? BlastAnimation.END_SCALE,
                    opacity: 0
                }, { easing: params?.shrinkEasing ?? BlastAnimation.SHRINK_EASING });
        });
    }
}
