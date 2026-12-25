import { TileAnimator } from '../TileAnimator';
import { ITileAnimation, ITileAnimationParams } from './ITileAnimation';

// См. docs/architecture/game/tile-and-ui.md#ISelectAnimationParams
export interface ISelectAnimationParams extends ITileAnimationParams {
    selected: boolean;
}

// См. docs/architecture/game/tile-and-ui.md#tile-animations
export class SelectAnimation implements ITileAnimation<ISelectAnimationParams> {
    public static readonly NAME: string = 'select';

    public readonly Name: string = SelectAnimation.NAME;

    public async Play(animator: TileAnimator, params: ISelectAnimationParams): Promise<void> {
        animator.SelectNode(params.selected);
    }
}
