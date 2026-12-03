import { TurnStepType } from '../../assets/scripts/core/turn/TurnStepType';
import { DropTilesStepPresenter } from '../../assets/scripts/game/controllers/steps/DropTilesStepPresenter';
import { checkerboard, createStepScene } from '../helpers';

describe('DropTilesStepPresenter: шаг падения без контроллера', () => {
    it('вид переезжает на клетку модели и едет с fallDuration/fallEasing', async () => {
        const { game, tiles, scene } = createStepScene(checkerboard());
        const tile = game.Board.GetTile(0, 0);
        const view = tiles.FindByTile(tile);
        const to = game.Board.GetCell(4, 0);

        await new DropTilesStepPresenter().Present({
            Type: TurnStepType.DropTiles, Moves: [{ Tile: tile, To: to }]
        } as any, scene);

        expect(view.Cell).toEqual(expect.objectContaining({ Row: 4, Col: 0 }));
        expect(tiles.Get(to)).toBe(view);
        expect(tiles.Get(game.Board.GetCell(0, 0))).toBeNull();
        expect(view.MoveTo).toHaveBeenCalledWith(
            expect.any(Number),
            expect.any(Number),
            game.Config.animation.tiles.fallDuration,
            game.Config.animation.tiles.fallEasing
        );
    });

    it('переезд встаёт на позицию из раскладки поля', async () => {
        const { game, tiles, scene } = createStepScene(checkerboard());
        const tile = game.Board.GetTile(0, 1);
        const view = tiles.FindByTile(tile);
        const to = game.Board.GetCell(3, 1);
        const expected = tiles.Position(to.Row, to.Col);

        await new DropTilesStepPresenter().Present({
            Type: TurnStepType.DropTiles, Moves: [{ Tile: tile, To: to }]
        } as any, scene);

        expect(view.MoveTo).toHaveBeenCalledWith(expected.x, expected.y, expect.any(Number), expect.any(String));
    });

    it('тайл без вида пропускается, остальные переезды продолжаются', async () => {
        const { game, tiles, scene } = createStepScene(checkerboard());
        const tile = game.Board.GetTile(0, 2);
        const view = tiles.FindByTile(tile);
        const to = game.Board.GetCell(4, 2);

        await expect(new DropTilesStepPresenter().Present({
            Type: TurnStepType.DropTiles,
            Moves: [{ Tile: null, To: to }, { Tile: tile, To: to }]
        } as any, scene)).resolves.toBeUndefined();

        expect(view.MoveTo).toHaveBeenCalledTimes(1);
        expect(tiles.Get(to)).toBe(view);
    });
});
