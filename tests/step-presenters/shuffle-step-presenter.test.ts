import { TurnStepType } from '../../assets/scripts/core/turn/TurnStepType';
import { ShuffleStepPresenter } from '../../assets/scripts/game/controllers/steps/ShuffleStepPresenter';
import { checkerboard, createStepScene } from '../helpers';

describe('ShuffleStepPresenter: шаг перемешивания без контроллера', () => {
    it('существующие виды переезжают на новые клетки через PlayShuffleMove', async () => {
        const { game, tiles, scene } = createStepScene(checkerboard());
        game.Board.Shuffle();
        const placement = game.Board.GetPlacements().filter((item) => {
            const view = tiles.FindByTile(item.Tile);
            return view && (view.Cell.Row !== item.Cell.Row || view.Cell.Col !== item.Cell.Col);
        })[0];
        expect(placement).toBeTruthy();
        const view = tiles.FindByTile(placement.Tile);

        await new ShuffleStepPresenter().Present({
            Type: TurnStepType.Shuffle, Placements: [placement]
        } as any, scene);

        expect(view.Cell).toEqual(expect.objectContaining({ Row: placement.Cell.Row, Col: placement.Cell.Col }));
        expect(tiles.Get(placement.Cell)).toBe(view);
        expect(view.PlayShuffleMove).toHaveBeenCalledWith(
            expect.any(Number), expect.any(Number), game.Config.animation.tiles.shuffleDuration,
            game.Config.animation.tiles.shuffleEasing
        );
    });

    it('тайл без вида пропускается, остальные виды встают на места', async () => {
        const { game, tiles, scene } = createStepScene(checkerboard());
        const placement = game.Board.GetPlacements()[0];
        const view = tiles.FindByTile(placement.Tile);

        await expect(new ShuffleStepPresenter().Present({
            Type: TurnStepType.Shuffle,
            Placements: [{ Tile: null, Cell: placement.Cell }, placement]
        } as any, scene)).resolves.toBeUndefined();

        expect(view.PlayShuffleMove).toHaveBeenCalledTimes(1);
        expect(tiles.Get(placement.Cell)).toBe(view);
    });
});
