import { TileAnimator } from '../TileAnimator';
import { ITileAnimation, ITileAnimationParams } from './ITileAnimation';

// См. docs/architecture/game/tile-and-ui.md#IMoveAnimationParams
export interface IMoveAnimationParams extends ITileAnimationParams {
    x: number;
    y: number;
    duration: number;
    easing?: string;
}

// См. docs/architecture/game/tile-and-ui.md#tile-animations
export class MoveAnimation implements ITileAnimation<IMoveAnimationParams> {
    public static readonly NAME: string = 'move';
    public static readonly DEFAULT_EASING: string = 'quadOut';

    public readonly Name: string = MoveAnimation.NAME;

    public async Play(animator: TileAnimator, params: IMoveAnimationParams): Promise<void> {
        if (!(params.duration > 0)) {
            animator.Cancel();
            animator.PlaceAt(params.x, params.y);
            return;
        }
        return animator.PlayTween(() => cc.tween(animator.Node)
            .to(params.duration, { position: cc.v3(params.x, params.y, 0) }, { easing: params?.easing ?? MoveAnimation.DEFAULT_EASING }));
    }
}
