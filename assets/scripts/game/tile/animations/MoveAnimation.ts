import { TileAnimator } from '../TileAnimator';
import { ITileAnimation, ITileAnimationParams } from './ITileAnimation';

export interface IMoveAnimationParams extends ITileAnimationParams {
    x: number;
    y: number;
    duration: number;
    /** Кривая перемещения; по умолчанию `DEFAULT_EASING`. */
    easing?: string;
}

/** Перемещение тайла: нулевая длительность — мгновенная постановка без твина. */
export class MoveAnimation implements ITileAnimation<IMoveAnimationParams> {
    public static readonly NAME: string = 'move';
    public static readonly DEFAULT_EASING: string = 'quadOut';

    public readonly Name: string = MoveAnimation.NAME;

    public Play(animator: TileAnimator, params: IMoveAnimationParams): Promise<void> {
        if (!(params.duration > 0)) {
            animator.Cancel();
            animator.PlaceAt(params.x, params.y);
            return Promise.resolve();
        }
        const easing = params.easing === undefined ? MoveAnimation.DEFAULT_EASING : params.easing;
        return animator.PlayTween(() => cc.tween(animator.Node)
            .to(params.duration, { position: cc.v3(params.x, params.y, 0) }, { easing: easing }));
    }
}
