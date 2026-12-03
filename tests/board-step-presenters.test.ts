import { Cell } from '../assets/scripts/core/Cell';
import { GameMode } from '../assets/scripts/core/GameMode';
import { TurnStepType } from '../assets/scripts/core/turn/TurnStepType';
import { BoardController } from '../assets/scripts/game/controllers/BoardController';
import {
    checkerboard, createBoardStage, createDeferred, createGame, findTileViewAt, flushPromises, startWithBoard, withCells
} from './helpers';

const groupOfThree = withCells(checkerboard(), [[4, 3, 'B'], [4, 4, 'B'], [4, 5, 'B']]);

async function buildScene() {
    const game = createGame({ seed: 11 });
    startWithBoard(game, checkerboard());
    const stage = createBoardStage();
    const controller = new BoardController(stage, game.Board, game.Config.animation);
    await controller.Build();
    return { game, stage, controller };
}

/** Сцена с готовым ходом: поле собрано, модель уже проиграла клик и вернула шаги. */
async function buildTurn() {
    const game = createGame({ seed: 11 });
    startWithBoard(game, groupOfThree);
    const stage = createBoardStage();
    const controller = new BoardController(stage, game.Board, game.Config.animation);
    await controller.Build();
    const result = game.ClickCell(4, 4);
    expect(result.Accepted).toBe(true);
    return { game, stage, controller, steps: result.Steps };
}

/** Сцена обмена: match-3 принимает свайп, первый шаг хода — `Swap`. */
async function buildSwapTurn() {
    const game = createGame({ mode: GameMode.Match3, seed: 11 });
    startWithBoard(game, withCells(checkerboard(), [[0, 2, 'Y'], [0, 3, 'G']]));
    const stage = createBoardStage();
    const controller = new BoardController(stage, game.Board, game.Config.animation);
    await controller.Build();
    const first = Cell.Create(0, 0);
    const second = Cell.Create(1, 0);
    const firstView = findTileViewAt(stage, 0, 0);
    const secondView = findTileViewAt(stage, 1, 0);
    const firstTile = firstView.Tile;
    const secondTile = secondView.Tile;
    const result = game.SwapCells(first, second);
    expect(result.Accepted).toBe(true);
    return { game, stage, controller, steps: result.Steps, firstView, secondView, firstTile, secondTile };
}

function viewOfTile(stage: ReturnType<typeof createBoardStage>, tile: any) {
    return stage.Created.filter((view) => view.Tile && view.Tile.Id === tile.Id)[0];
}


function stepOf<T>(steps: any[], type: TurnStepType): T {
    return steps.filter((step) => step.Type === type)[0] as T;
}

/**
 * Контракт проигрывания шагов: каждый шаг получает готовую инструкцию из модели,
 * возвращает промис анимации, а следующий шаг стартует только после её завершения.
 * Набор шагов и порядок вызовов видов при переносе шагов в презентеры не меняются.
 */
describe('Проигрывание шагов хода: контракт шаг → анимация', () => {
    it('Swap: виды меняются клетками в индексе и едут навстречу с swapDuration/swapEasing', async () => {
        const { game, controller, steps, firstView, secondView, firstTile, secondTile } = await buildSwapTurn();
        const swap = stepOf<any>(steps, TurnStepType.Swap);

        await controller.PlaySteps([swap]);

        expect(firstView.Cell).toEqual(expect.objectContaining({ Row: 1, Col: 0 }));
        expect(secondView.Cell).toEqual(expect.objectContaining({ Row: 0, Col: 0 }));
        expect(firstView.Tile).toBe(firstTile);
        expect(secondView.Tile).toBe(secondTile);
        expect(firstView.MoveTo).toHaveBeenCalledWith(
            expect.any(Number),
            expect.any(Number),
            game.Config.animation.tiles.swapDuration,
            game.Config.animation.tiles.swapEasing
        );
        expect(secondView.MoveTo).toHaveBeenCalledWith(
            expect.any(Number),
            expect.any(Number),
            game.Config.animation.tiles.swapDuration,
            game.Config.animation.tiles.swapEasing
        );
    });

    it('шаги идут строго по очереди: Refill ждёт завершения DropTiles', async () => {
        const { stage, controller, steps } = await buildTurn();
        const drop = stepOf<any>(steps, TurnStepType.DropTiles);
        const refill = stepOf<any>(steps, TurnStepType.Refill);
        expect(drop.Moves.length).toBeGreaterThan(0);

        const deferred = createDeferred<void>();
        viewOfTile(stage, drop.Moves[0].Tile).MoveTo.mockReturnValueOnce(deferred.promise);
        const spawnFalls = () => stage.Created
            .filter((view) => view.PlaySpawnFall.mock.calls.length > 0).length;

        const playing = controller.PlaySteps([drop, refill]);
        await flushPromises();
        expect(spawnFalls()).toBe(0);

        deferred.resolve();
        await playing;
        expect(spawnFalls()).toBe(refill.Spawns.length);
    });

    it('DropTiles: вид переезжает на клетку модели и едет с fallDuration/fallEasing', async () => {
        const { game, stage, controller, steps } = await buildTurn();
        const drop = stepOf<any>(steps, TurnStepType.DropTiles);
        const move = drop.Moves[0];
        const view = viewOfTile(stage, move.Tile);

        await controller.PlaySteps([drop]);

        expect(view.Cell).toEqual(expect.objectContaining({ Row: move.To.Row, Col: move.To.Col }));
        expect(view.MoveTo).toHaveBeenCalledWith(
            expect.any(Number),
            expect.any(Number),
            game.Config.animation.tiles.fallDuration,
            game.Config.animation.tiles.fallEasing
        );
    });

    it('Refill: на каждый спавн создаётся вид и играет PlaySpawnFall(spawnDuration, 0)', async () => {
        const { game, stage, controller, steps } = await buildTurn();
        const refill = stepOf<any>(steps, TurnStepType.Refill);
        const createdBefore = stage.Created.length;
        expect(refill.Spawns.length).toBeGreaterThan(0);

        await controller.PlaySteps(steps);

        expect(stage.Created.length).toBe(createdBefore + refill.Spawns.length);
        const spawned = stage.Created.slice(createdBefore);
        refill.Spawns.forEach((spawn: any) => {
            const view = spawned.filter((item) => item.Tile && item.Tile.Id === spawn.Tile.Id)[0];
            expect(view).toBeTruthy();
            expect(view.SetTile).toHaveBeenCalledWith(
                spawn.Tile, expect.objectContaining({ Row: spawn.Cell.Row, Col: spawn.Cell.Col })
            );
            expect(view.PlaySpawnFall).toHaveBeenCalledWith(
                expect.any(Number), expect.any(Number), game.Config.animation.tiles.spawnDuration, 0,
                game.Config.animation.tiles.spawnEasing
            );
        });
    });

    it('Shuffle: существующие виды переезжают через PlayShuffleMove', async () => {
        const { game, stage, controller } = await buildScene();
        game.Board.Shuffle();
        const placements = game.Board.GetPlacements();
        const moved = placements.filter((placement) => {
            const view = viewOfTile(stage, placement.Tile);
            return view && (view.Cell.Row !== placement.Cell.Row || view.Cell.Col !== placement.Cell.Col);
        })[0];
        expect(moved).toBeTruthy();

        await controller.PlaySteps([{ Type: TurnStepType.Shuffle, Placements: placements } as any]);

        const view = viewOfTile(stage, moved.Tile);
        expect(view.Cell).toEqual(expect.objectContaining({ Row: moved.Cell.Row, Col: moved.Cell.Col }));
        expect(view.PlayShuffleMove).toHaveBeenCalledWith(
            expect.any(Number), expect.any(Number), game.Config.animation.tiles.shuffleDuration,
            game.Config.animation.tiles.shuffleEasing
        );
    });

    it('неизвестный тип шага пропускается, следующие шаги продолжают цепочку', async () => {
        const { stage, controller, steps } = await buildTurn();
        const blast = stepOf<any>(steps, TurnStepType.Blast);
        const view = findTileViewAt(stage, 4, 4);

        await controller.PlaySteps([{ Type: 'unknown' } as any, blast]);

        expect(view.PlayBlast).toHaveBeenCalledTimes(1);
    });

    it('пустой список шагов резолвится и не трогает виды', async () => {
        const { stage, controller } = await buildScene();
        const createdBefore = stage.Created.length;

        await expect(controller.PlaySteps([])).resolves.toBeUndefined();

        expect(stage.Created.length).toBe(createdBefore);
        expect(stage.Created.some((view) => view.PlayBlast.mock.calls.length > 0)).toBe(false);
    });
});
