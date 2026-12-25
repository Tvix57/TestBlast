import { TileAnimator } from '../TileAnimator';
import { ITileAnimation, ITileAnimationParams } from './ITileAnimation';

// См. docs/architecture/game/tile-and-ui.md#IAppearAnimationParams
export interface IAppearAnimationParams extends ITileAnimationParams {
    duration: number;
    delay: number;
    startScale?: number;
    easing?: string;
}

// См. docs/architecture/game/tile-and-ui.md#tile-animations
export class AppearAnimation implements ITileAnimation<IAppearAnimationParams> {
    public static readonly NAME: string = 'appear';
    public static readonly START_SCALE: number = 0;
    public static readonly EASING: string = 'backOut';

    public readonly Name: string = AppearAnimation.NAME;

    public Play(animator: TileAnimator, params: IAppearAnimationParams): Promise<void> {
        return animator.PlayTween(() => {
            animator.Node.scale = params?.startScale ?? AppearAnimation.START_SCALE;
            return cc.tween(animator.Node)
                .delay(params.delay)
                .to(params.duration, { scale: 1 }, { easing: params?.easing ?? AppearAnimation.EASING });
        });
    }
}
