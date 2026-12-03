import { TileType } from '../../assets/scripts/core/Tile';
import { TurnStepType } from '../../assets/scripts/core/turn/TurnStepType';
import { BlastStepPresenter } from '../../assets/scripts/game/controllers/steps/BlastStepPresenter';
import { checkerboard, createDeferred, createStepScene, findTileViewAt, flushPromises } from '../helpers';

describe('BlastStepPresenter: шаг взрыва без контроллера', () => {
    it('Primary сгорает со стаггером, затем виды уничтожаются и освобождаются', async () => {
        const { game, stage, tiles, scene } = createStepScene(checkerboard());
        const first = game.Board.GetCell(4, 3);
        const second = game.Board.GetCell(4, 5);
        const firstView = findTileViewAt(stage, 4, 3);
        const secondView = findTileViewAt(stage, 4, 5);
        const animation = game.Config.animation;

        await new BlastStepPresenter().Present({
            Type: TurnStepType.Blast, Primary: [first, second], Chain: [], Points: 0, Spawned: null
        } as any, scene);

        expect(firstView.PlayBlast).toHaveBeenCalledWith(
            animation.blast.blastDuration, 0, animation.blast.blastScale, animation.blast.blastGrowEasing, animation.blast.blastShrinkEasing
        );
        expect(secondView.PlayBlast).toHaveBeenCalledWith(
            animation.blast.blastDuration, animation.blast.blastStagger, animation.blast.blastScale,
            animation.blast.blastGrowEasing, animation.blast.blastShrinkEasing
        );
        expect(stage.Released).toEqual(expect.arrayContaining([firstView, secondView]));
        expect(tiles.Get(first)).toBeNull();
        expect(tiles.Get(second)).toBeNull();
    });

    it('Chain стартует параллельно Primary с задержкой из конфига и не ждёт её схлопывания', async () => {
        const { game, stage, tiles, scene } = createStepScene(checkerboard());
        const primary = game.Board.GetCell(4, 4);
        const chained = game.Board.GetCell(0, 0);
        const primaryView = findTileViewAt(stage, 4, 4);
        const chainedView = findTileViewAt(stage, 0, 0);
        const deferred = createDeferred<void>();
        primaryView.PlayBlast.mockReturnValueOnce(deferred.promise);

        const playing = new BlastStepPresenter().Present({
            Type: TurnStepType.Blast, Primary: [primary], Chain: [chained], Points: 0, Spawned: null
        } as any, scene);
        await flushPromises();

        expect(chainedView.PlayBlast).toHaveBeenCalledWith(
            game.Config.animation.blast.blastDuration, game.Config.animation.blast.blastChainDelay,
            game.Config.animation.blast.blastScale, game.Config.animation.blast.blastGrowEasing,
            game.Config.animation.blast.blastShrinkEasing
        );
        expect(tiles.Get(primary)).toBe(primaryView);

        deferred.resolve();
        await playing;

        expect(stage.Released).toContain(chainedView);
        expect(tiles.Get(chained)).toBeNull();
        expect(tiles.Get(primary)).toBeNull();
    });

    it('Spawned создаёт вид супер-тайла последним шагом', async () => {
        const { game, stage, tiles, scene } = createStepScene(checkerboard());
        const cell = game.Board.GetCell(4, 4);
        const tile = game.Board.CreateTile(TileType.Bomb);
        const createdBefore = stage.Created.length;

        await new BlastStepPresenter().Present({
            Type: TurnStepType.Blast,
            Primary: [cell],
            Chain: [],
            Points: 0,
            Spawned: { Cell: cell, Tile: tile, Type: TileType.Bomb }
        } as any, scene);

        const spawned = stage.Created[createdBefore];
        expect(spawned).toBeTruthy();
        expect(spawned.SetTile).toHaveBeenCalledWith(tile, expect.objectContaining({ Row: 4, Col: 4 }));
        expect(spawned.PlaySuperSpawn).toHaveBeenCalledWith(
            game.Config.animation.blast.superSpawnDuration,
            game.Config.animation.blast.superSpawnGrowEasing,
            game.Config.animation.blast.superSpawnShrinkEasing
        );
        expect(tiles.Get(cell)).toBe(spawned);
        expect(tiles.FindByTile(tile)).toBe(spawned);
    });

    it('клетка без вида в Primary пропускается, остальные клетки сгорают', async () => {
        const { game, stage, tiles, scene } = createStepScene(checkerboard());
        const empty = game.Board.GetCell(0, 0);
        const filled = game.Board.GetCell(0, 1);
        const filledView = findTileViewAt(stage, 0, 1);
        tiles.Destroy(tiles.Get(empty));

        await new BlastStepPresenter().Present({
            Type: TurnStepType.Blast, Primary: [empty, filled], Chain: [], Points: 0, Spawned: null
        } as any, scene);

        expect(filledView.PlayBlast).toHaveBeenCalledWith(
            game.Config.animation.blast.blastDuration, game.Config.animation.blast.blastStagger,
            game.Config.animation.blast.blastScale, game.Config.animation.blast.blastGrowEasing,
            game.Config.animation.blast.blastShrinkEasing
        );
        expect(stage.Released).toContain(filledView);
    });

    it('Spawned без вида от сцены не ломает шаг', async () => {
        const { game, stage, scene } = createStepScene(checkerboard());
        const cell = game.Board.GetCell(4, 4);
        stage.CreateTileView = () => null;

        await expect(new BlastStepPresenter().Present({
            Type: TurnStepType.Blast,
            Primary: [cell],
            Chain: [],
            Points: 0,
            Spawned: { Cell: cell, Tile: game.Board.CreateTile(TileType.Bomb), Type: TileType.Bomb }
        } as any, scene)).resolves.toBeUndefined();
    });

    it('новое поколение действий обрывает шаг: виды не уничтожаются и супер-тайла нет', async () => {
        const { game, stage, scene } = createStepScene(checkerboard());
        const primary = game.Board.GetCell(4, 4);
        const chained = game.Board.GetCell(0, 0);
        const primaryView = findTileViewAt(stage, 4, 4);
        const chainedView = findTileViewAt(stage, 0, 0);
        const createdBefore = stage.Created.length;
        const primaryDeferred = createDeferred<void>();
        const chainDeferred = createDeferred<void>();
        primaryView.PlayBlast.mockReturnValueOnce(primaryDeferred.promise);
        chainedView.PlayBlast.mockReturnValueOnce(chainDeferred.promise);

        const playing = new BlastStepPresenter().Present({
            Type: TurnStepType.Blast,
            Primary: [primary],
            Chain: [chained],
            Points: 0,
            Spawned: { Cell: chained, Tile: game.Board.CreateTile(TileType.Bomb), Type: TileType.Bomb }
        } as any, scene);
        await flushPromises();

        scene.Begin();
        primaryDeferred.resolve();
        chainDeferred.resolve();
        await playing;

        expect(chainedView.PlayBlast).toHaveBeenCalledTimes(1);
        expect(stage.Released).not.toContain(primaryView);
        expect(stage.Released).not.toContain(chainedView);
        expect(stage.Created.length).toBe(createdBefore);
    });
});
