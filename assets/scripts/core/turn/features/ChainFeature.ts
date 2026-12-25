import { Cell, ICell } from '../../Cell';
import { EffectArea } from '../EffectArea';
import { TurnContext } from '../TurnContext';

// См. docs/architecture/core/turn/features.md#IChainResult
export interface IChainResult {
    Ordered: ICell[];
    Chain: ICell[];
}

// См. docs/architecture/core/turn/features.md#chain-feature
export class ChainFeature {
    public Resolve(context: TurnContext, seeds: ICell[]): IChainResult {
        const ordered: ICell[] = [];
        const visited = new Set<number>();
        const fromEffect = new Set<number>();
        const seedKeys = new Set<number>();
        seeds.forEach((cell) => seedKeys.add(this.keyOf(context, cell)));

        const queue = seeds.slice();
        let head = 0;
        while (head < queue.length) {
            const cell = queue[head++];
            const key = this.keyOf(context, cell);
            if (visited.has(key)) {
                continue;
            }
            const tile = context.Board.GetTile(cell.Row, cell.Col);
            if (!tile) {
                continue;
            }
            visited.add(key);
            ordered.push(cell);
            if (!tile.IsSuper) {
                continue;
            }
            const effect = context.Rules.GetSuperEffect(tile.Type);
            if (!effect) {
                continue;
            }
            EffectArea.Expand(context.Board, effect.shape, effect.radius, cell).forEach((target) => {
                const targetKey = this.keyOf(context, target);
                if (visited.has(targetKey)) {
                    return;
                }
                fromEffect.add(targetKey);
                queue.push(target);
            });
        }

        const chain = ordered.filter((cell) => {
            const key = this.keyOf(context, cell);
            return fromEffect.has(key) && !seedKeys.has(key);
        });
        return { Ordered: ordered, Chain: chain };
    }

    private keyOf(context: TurnContext, cell: ICell): number {
        return Cell.Key(cell.Row, cell.Col, context.Board.Columns);
    }
}
