import { TileAnimator } from '../TileAnimator';
import { ITileAnimation, ITileAnimationParams } from './ITileAnimation';

// См. docs/architecture/game/tile-and-ui.md#ISuperSpawnAnimationParams
export interface ISuperSpawnAnimationParams extends ITileAnimationParams {
    duration: number;
    overshoot?: number;
    growShare?: number;
    growEasing?: string;
    shrinkEasing?: string;
}

// См. docs/architecture/game/tile-and-ui.md#tile-animations
export class SuperSpawnAnimation implements ITileAnimation<ISuperSpawnAnimationParams> {
    public static readonly NAME: string = 'superSpawn';
    public static readonly OVERSHOOT: number = 1.2;
    public static readonly GROW_SHARE: number = 0.6;
    public static readonly GROW_EASING: string = 'quadOut';
    public static readonly SHRINK_EASING: string = 'quadIn';
    public static readonly FLASH_OPACITY: number = 150;

    public readonly Name: string = SuperSpawnAnimation.NAME;

    public Play(animator: TileAnimator, params: ISuperSpawnAnimationParams): Promise<void> {
        return animator.PlayTween(() => {
            animator.Node.scale = 0;
            return cc.tween(animator.Node)
                .to(params.duration * (params?.growShare ?? SuperSpawnAnimation.GROW_SHARE), {
                    scale: params?.overshoot ?? SuperSpawnAnimation.OVERSHOOT,
                    opacity: SuperSpawnAnimation.FLASH_OPACITY
                }, { easing: params?.growEasing ?? SuperSpawnAnimation.GROW_EASING })
                .to(params.duration * (1 - (params?.growShare ?? SuperSpawnAnimation.GROW_SHARE)), {
                    scale: 1,
                    opacity: 255
                }, { easing: params?.shrinkEasing ?? SuperSpawnAnimation.SHRINK_EASING });
        });
    }
}
