import { TurnStepType } from '../../assets/scripts/core/turn/TurnStepType';
import { SwapStepPresenter } from '../../assets/scripts/game/controllers/steps/SwapStepPresenter';
import { checkerboard, createStepScene } from '../helpers';

describe('SwapStepPresenter: шаг обмена без контроллера', () => {
    it('виды меняются клетками в индексе и едут за swapDuration с кривой из конфига', async () => {
        const { game, tiles, scene } = createStepScene(checkerboard());
        const first = game.Board.GetCell(0, 0);
        const second = game.Board.GetCell(0, 2);
        const firstView = tiles.Get(first);
        const secondView = tiles.Get(second);

        await new SwapStepPresenter().Present({
            Type: TurnStepType.Swap, First: first, Second: second
        } as any, scene);

        expect(firstView.Cell).toEqual(expect.objectContaining({ Row: 0, Col: 2 }));
        expect(secondView.Cell).toEqual(expect.objectContaining({ Row: 0, Col: 0 }));
        expect(tiles.Get(second)).toBe(firstView);
        expect(tiles.Get(first)).toBe(secondView);
        expect(firstView.MoveTo).toHaveBeenCalledWith(
            expect.any(Number), expect.any(Number), game.Config.animation.tiles.swapDuration,
            game.Config.animation.tiles.swapEasing
        );
        expect(secondView.MoveTo).toHaveBeenCalledWith(
            expect.any(Number), expect.any(Number), game.Config.animation.tiles.swapDuration,
            game.Config.animation.tiles.swapEasing
        );
    });

    it('обмен с пустой клеткой двигает только существующий вид', async () => {
        const { game, tiles, scene } = createStepScene(checkerboard());
        const first = game.Board.GetCell(0, 0);
        const empty = { Row: 99, Col: 99, Type: 0, Tile: null };
        const firstView = tiles.Get(first);

        await expect(new SwapStepPresenter().Present({
            Type: TurnStepType.Swap, First: first, Second: empty
        } as any, scene)).resolves.toBeUndefined();

        expect(firstView.MoveTo).toHaveBeenCalledTimes(1);
        expect(firstView.Cell).toEqual(expect.objectContaining({ Row: 99, Col: 99 }));
    });

    it('обмен двух клеток без видов завершается сразу', async () => {
        const { scene } = createStepScene(checkerboard());

        await expect(new SwapStepPresenter().Present({
            Type: TurnStepType.Swap,
            First: { Row: 98, Col: 98, Type: 0, Tile: null },
            Second: { Row: 99, Col: 99, Type: 0, Tile: null }
        } as any, scene)).resolves.toBeUndefined();
    });
});
