import { TileAnimator } from '../TileAnimator';
import { ITileAnimation, ITileAnimationParams } from './ITileAnimation';

// См. docs/architecture/game/tile-and-ui.md#ISpawnFallAnimationParams
export interface ISpawnFallAnimationParams extends ITileAnimationParams {
    x: number;
    y: number;
    duration: number;
    delay: number;
    startScale?: number;
    easing?: string;
}

// См. docs/architecture/game/tile-and-ui.md#tile-animations
export class SpawnFallAnimation implements ITileAnimation<ISpawnFallAnimationParams> {
    public static readonly NAME: string = 'spawnFall';
    public static readonly START_SCALE: number = 0.85;
    public static readonly EASING: string = 'quadIn';

    public readonly Name: string = SpawnFallAnimation.NAME;

    public Play(animator: TileAnimator, params: ISpawnFallAnimationParams): Promise<void> {
        return animator.PlayTween(() => {
            animator.Node.scale = params?.startScale ?? SpawnFallAnimation.START_SCALE;
            return cc.tween(animator.Node)
                .delay(params.delay)
                .to(params.duration, {
                    position: cc.v3(params.x, params.y, 0),
                    scale: 1
                }, { easing: params?.easing ?? SpawnFallAnimation.EASING });
        });
    }
}
