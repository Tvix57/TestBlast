import { TurnContext } from '../TurnContext';
import { ITurnDraft, ITurnFeature } from '../TurnFeature';

/**
 * Списание хода: единственное место, где счётчик ходов уменьшается.
 *
 * Фича стоит между взрывом и падением, поэтому модель списывает ход в той же точке,
 * где это видит игрок; стоит ли ход — решает `ITurnDraft.CostsMove`.
 */
export class MovesFeature implements ITurnFeature {
    public Apply(context: TurnContext, draft: ITurnDraft): void {
        MovesFeature.Spend(context, draft.CostsMove);
    }

    /** Списание без конвейера: путь бустера, который закончился без взрыва. */
    public static Spend(context: TurnContext, costsMove: boolean): void {
        if (!costsMove) {
            return;
        }
        context.Moves.Spend();
    }
}
