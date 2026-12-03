import { TileAnimator } from '../TileAnimator';
import { ITileAnimation, ITileAnimationParams } from './ITileAnimation';

export interface ISelectAnimationParams extends ITileAnimationParams {
    selected: boolean;
}

/** Выделение тайла: подсветка масштабом; промис не нужен, кадр живёт своим твином. */
export class SelectAnimation implements ITileAnimation<ISelectAnimationParams> {
    public static readonly NAME: string = 'select';

    public readonly Name: string = SelectAnimation.NAME;

    public Play(animator: TileAnimator, params: ISelectAnimationParams): Promise<void> {
        animator.SelectNode(params.selected);
        return Promise.resolve();
    }
}
