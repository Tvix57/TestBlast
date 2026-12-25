import { TileAnimator } from '../TileAnimator';
import { ITileAnimation, ITileAnimationParams } from './ITileAnimation';

// См. docs/architecture/game/tile-and-ui.md#IShuffleAnimationParams
export interface IShuffleAnimationParams extends ITileAnimationParams {
    x: number;
    y: number;
    duration: number;
    startScale?: number;
    easing?: string;
}

// См. docs/architecture/game/tile-and-ui.md#tile-animations
export class ShuffleAnimation implements ITileAnimation<IShuffleAnimationParams> {
    public static readonly NAME: string = 'shuffle';
    public static readonly START_SCALE: number = 0.9;
    public static readonly EASING: string = 'quadInOut';

    public readonly Name: string = ShuffleAnimation.NAME;

    public Play(animator: TileAnimator, params: IShuffleAnimationParams): Promise<void> {
        return animator.PlayTween(() => {
            animator.Node.scale = params?.startScale ?? ShuffleAnimation.START_SCALE;
            return cc.tween(animator.Node)
                .to(params.duration, {
                    position: cc.v3(params.x, params.y, 0),
                    scale: 1
                }, { easing: params?.easing ?? ShuffleAnimation.EASING });
        });
    }
}
