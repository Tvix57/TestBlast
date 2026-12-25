import { TileType } from '../../assets/scripts/core/Tile';
import { TurnStepType } from '../../assets/scripts/core/turn/TurnStepType';
import { RefillStepPresenter } from '../../assets/scripts/game/controllers/steps/RefillStepPresenter';
import { checkerboard, createStepScene } from '../helpers';

describe('RefillStepPresenter: шаг дозаполнения без контроллера', () => {
    it('на каждый спавн создаёт вид и играет PlaySpawnFall(spawnDuration, 0) с кривой из конфига', async () => {
        const { game, stage, tiles, scene } = createStepScene(checkerboard());
        const createdBefore = stage.Created.length;
        const spawn = {
            Tile: game.Board.CreateTile(TileType.Red),
            Cell: game.Board.GetCell(2, 2),
            FromRow: -1
        };

        await new RefillStepPresenter().Present({
            Type: TurnStepType.Refill, Spawns: [spawn]
        } as any, scene);

        expect(stage.Created.length).toBe(createdBefore + 1);
        const view = stage.Created[createdBefore];
        expect(view.SetTile).toHaveBeenCalledWith(spawn.Tile, spawn.Cell);
        expect(view.PlaySpawnFall).toHaveBeenCalledWith(
            expect.any(Number), expect.any(Number), game.Config.animation.tiles.spawnDuration, 0,
            game.Config.animation.tiles.spawnEasing
        );
        expect(tiles.Get(spawn.Cell)).toBe(view);
        expect(tiles.FindByTile(spawn.Tile)).toBe(view);
    });

    it('вид появляется на позиции верхней строки и падает в клетку модели', async () => {
        const { game, tiles, scene } = createStepScene(checkerboard());
        const spawn = {
            Tile: game.Board.CreateTile(TileType.Green),
            Cell: game.Board.GetCell(5, 6),
            FromRow: -1
        };
        const start = tiles.Position(spawn.FromRow, 6);
        const target = tiles.Position(5, 6);

        await new RefillStepPresenter().Present({
            Type: TurnStepType.Refill, Spawns: [spawn]
        } as any, scene);

        const view = tiles.Get(spawn.Cell);
        expect(view.PlaceAt).toHaveBeenCalledWith(start.x, start.y);
        expect(view.PlaySpawnFall).toHaveBeenCalledWith(target.x, target.y, expect.any(Number), 0, expect.any(String));
    });

    it('спавн без вида от сцены пропускается', async () => {
        const { game, stage, tiles, scene } = createStepScene(checkerboard());
        const cell = game.Board.GetCell(2, 3);
        const createdBefore = stage.Created.length;
        const existing = tiles.Get(cell);
        stage.CreateTileView = () => null;

        await expect(new RefillStepPresenter().Present({
            Type: TurnStepType.Refill,
            Spawns: [{ Tile: game.Board.CreateTile(TileType.Blue), Cell: cell, FromRow: -1 }]
        } as any, scene)).resolves.toBeUndefined();

        expect(stage.Created.length).toBe(createdBefore);
        expect(existing.PlaySpawnFall).not.toHaveBeenCalled();
    });

    it('пустой список спавнов завершается сразу и ничего не создаёт', async () => {
        const { stage, scene } = createStepScene(checkerboard());
        const createdBefore = stage.Created.length;

        await expect(new RefillStepPresenter().Present({
            Type: TurnStepType.Refill, Spawns: []
        } as any, scene)).resolves.toBeUndefined();

        expect(stage.Created.length).toBe(createdBefore);
    });
});
