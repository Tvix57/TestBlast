import { Cell } from '../assets/scripts/core/Cell';
import { GameMode } from '../assets/scripts/core/GameMode';
import { GameResult, GameState } from '../assets/scripts/core/GameResult';
import { ITurnStep } from '../assets/scripts/core/turn/TurnResult';
import { TurnStepType } from '../assets/scripts/core/turn/TurnStepType';
import { GameController } from '../assets/scripts/game/GameController';
import {
    checkerboard, createBoardView, createBoostersView, createClock, createDeferred, createGame, createLogger,
    flushPromises, setBoard, withCells
} from './helpers';

const groupOfThree = withCells(checkerboard(), [[4, 3, 'B'], [4, 4, 'B'], [4, 5, 'B']]);

describe('GameController: ввод, анимации и финал', () => {
    it('Start запускает модель и пересобирает поле', () => {
        const game = createGame();
        const view = createBoardView();
        const controller = new GameController(game, view, createBoostersView(), createLogger());

        controller.Start();

        expect(game.State).toBe(GameState.Playing);
        expect(view.Build).toHaveBeenCalledTimes(1);
    });

    it('до старта матча клик не доходит до вида', () => {
        const game = createGame();
        const view = createBoardView();
        const controller = new GameController(game, view, createBoostersView(), createLogger());

        controller.OnTileClick(Cell.Create(4, 4));

        expect(view.PlayInvalid).not.toHaveBeenCalled();
        expect(view.PlaySteps).not.toHaveBeenCalled();
        expect(game.State).toBe(GameState.Waiting);
    });

    it('режим без клика и обмена: жест не ставит выделение и сообщает об отказе', () => {
        const game = createGame({ targetScore: 100000 });
        const view = createBoardView();
        const logger = createLogger();
        const controller = new GameController(game, view, createBoostersView(), logger);
        controller.Start();
        jest.spyOn(game, 'Accepts').mockReturnValue(false);

        controller.OnTileClick(Cell.Create(4, 4));

        expect(view.PlayInvalid).not.toHaveBeenCalled();
        expect(view.PlaySteps).not.toHaveBeenCalled();
        expect(logger.Error).toHaveBeenCalledWith(expect.stringContaining('ни клик, ни обмен'));
    });

    it('после старта отклонённый ход проигрывает анимацию отказа', () => {
        const game = createGame();
        const view = createBoardView();
        const controller = new GameController(game, view, createBoostersView(), createLogger());
        controller.Start();
        setBoard(game.Board, checkerboard());

        controller.OnTileClick(Cell.Create(4, 4));

        expect(view.PlayInvalid).toHaveBeenCalledWith(Cell.Create(4, 4));
        expect(view.PlaySteps).not.toHaveBeenCalled();
    });

    it('принятый ход блокирует ввод до конца анимации и один раз разблокирует', async () => {
        const game = createGame({ movesLimit: 3, targetScore: 100000 });
        const view = createBoardView();
        const animation = createDeferred<void>();
        view.PlaySteps.mockReturnValue(animation.promise);
        const controller = new GameController(game, view, createBoostersView(), createLogger());
        controller.Start();
        setBoard(game.Board, groupOfThree);

        controller.OnTileClick(Cell.Create(4, 4));
        expect(view.Lock).toHaveBeenCalledTimes(1);
        expect(game.Moves.Left).toBe(2);

        // Повторный клик во время хода не запускает второй ход.
        controller.OnTileClick(Cell.Create(4, 4));
        expect(game.Moves.Left).toBe(2);
        expect(view.PlaySteps).toHaveBeenCalledTimes(1);

        animation.resolve();
        await flushPromises();

        expect(view.Unlock).toHaveBeenCalledTimes(1);
    });

    it('ошибка анимации уходит в логгер и не оставляет ввод заблокированным', async () => {
        const game = createGame({ movesLimit: 3, targetScore: 100000 });
        const view = createBoardView();
        const logger = createLogger();
        view.PlaySteps.mockReturnValue(Promise.reject(new Error('animation failed')));
        const controller = new GameController(game, view, createBoostersView(), logger);
        controller.Start();
        setBoard(game.Board, groupOfThree);

        controller.OnTileClick(Cell.Create(4, 4));
        await flushPromises();

        expect(view.Unlock).toHaveBeenCalledTimes(1);
        expect(logger.Error).toHaveBeenCalledWith(expect.stringContaining('ошибка анимации хода'));

        setBoard(game.Board, groupOfThree);
        controller.OnTileClick(Cell.Create(4, 4));
        expect(view.PlaySteps).toHaveBeenCalledTimes(2);
    });

    it('сообщает о финале один раз — после завершения анимации хода', async () => {
        const game = createGame({ targetScore: 30, timeLimitSeconds: 60 });
        const view = createBoardView();
        const controller = new GameController(game, view, createBoostersView(), createLogger());
        const onFinished = jest.fn();
        controller.AddHandler({ OnMatchEnded: onFinished });
        controller.Start();
        setBoard(game.Board, groupOfThree);

        controller.OnTileClick(Cell.Create(4, 4));
        expect(onFinished).not.toHaveBeenCalled();

        await flushPromises();

        expect(game.State).toBe(GameState.Finished);
        expect(onFinished).toHaveBeenCalledTimes(1);
        expect(onFinished).toHaveBeenCalledWith(GameResult.Win);

        controller.ExpireTimer();
        controller.OnTileClick(Cell.Create(4, 3));
        expect(onFinished).toHaveBeenCalledTimes(1);
    });

    it('ExpireTimer завершает матч поражением и уведомляет сцену один раз', () => {
        const clock = createClock();
        const game = createGame({ timeLimitSeconds: 1, targetScore: 100000, clock: clock.source });
        const view = createBoardView();
        const controller = new GameController(game, view, createBoostersView(), createLogger());
        const onFinished = jest.fn();
        controller.AddHandler({ OnMatchEnded: onFinished });
        controller.Start();

        clock.advance(2);
        controller.ExpireTimer();
        controller.ExpireTimer();

        expect(game.State).toBe(GameState.Finished);
        expect(game.Result).toBe(GameResult.Lose);
        expect(onFinished).toHaveBeenCalledTimes(1);
        expect(onFinished).toHaveBeenCalledWith(GameResult.Lose);
    });

    it('Start после финала снова разрешает ход и сбрасывает уведомление', async () => {
        const game = createGame({ targetScore: 30, timeLimitSeconds: 60 });
        const view = createBoardView();
        const controller = new GameController(game, view, createBoostersView(), createLogger());
        const onFinished = jest.fn();
        controller.AddHandler({ OnMatchEnded: onFinished });
        controller.Start();
        setBoard(game.Board, groupOfThree);
        controller.OnTileClick(Cell.Create(4, 4));
        await flushPromises();
        expect(onFinished).toHaveBeenCalledTimes(1);

        controller.Start();

        expect(view.Build).toHaveBeenCalledTimes(2);
        expect(game.State).toBe(GameState.Playing);
        expect(game.Result).toBe(GameResult.None);
    });

    it('подписывается на каналы доски и бустеров и снимает подписки в Dispose', () => {
        const view = createBoardView();
        const boosters = createBoostersView();
        const controller = new GameController(createGame(), view, boosters, createLogger());

        expect(view.AddHandler).toHaveBeenCalledTimes(1);
        expect(view.AddHandler).toHaveBeenCalledWith(controller);
        expect(boosters.AddHandler).toHaveBeenCalledWith(controller);

        controller.Dispose();

        expect(view.RemoveHandler).toHaveBeenCalledWith(controller);
        expect(boosters.RemoveHandler).toHaveBeenCalledWith(controller);
    });

    it('финал рассылается всем подписчикам канала', async () => {
        const game = createGame({ targetScore: 30, timeLimitSeconds: 60 });
        const view = createBoardView();
        const controller = new GameController(game, view, createBoostersView(), createLogger());
        const first = jest.fn();
        const second = jest.fn();
        controller.AddHandler({ OnMatchEnded: first });
        controller.AddHandler({ OnMatchEnded: second });
        controller.Start();
        setBoard(game.Board, groupOfThree);

        controller.OnTileClick(Cell.Create(4, 4));
        await flushPromises();

        expect(first).toHaveBeenCalledWith(GameResult.Win);
        expect(second).toHaveBeenCalledWith(GameResult.Win);
    });

    it('после Dispose финал не рассылается', () => {
        const clock = createClock();
        const game = createGame({ timeLimitSeconds: 1, targetScore: 100000, clock: clock.source });
        const controller = new GameController(game, createBoardView(), createBoostersView(), createLogger());
        const onFinished = jest.fn();
        controller.AddHandler({ OnMatchEnded: onFinished });
        controller.Start();
        controller.Dispose();

        clock.advance(2);
        controller.ExpireTimer();

        expect(onFinished).not.toHaveBeenCalled();
    });
});

describe('GameController: свайп и режимы ввода', () => {
    const swipeBoard = () => withCells(checkerboard(), [[0, 2, 'Y'], [0, 3, 'G']]);

    it('в blast свайп не обменивает тайлы, а работает кликом по исходной клетке', () => {
        const game = createGame({ movesLimit: 5, targetScore: 100000 });
        const view = createBoardView();
        const controller = new GameController(game, view, createBoostersView(), createLogger());
        controller.Start();
        setBoard(game.Board, groupOfThree);
        const origin = Cell.Create(4, 4);

        controller.OnSwipe(origin, Cell.Create(4, 5));

        expect(view.PlaySteps).toHaveBeenCalledTimes(1);
        expect(view.PlayInvalid).not.toHaveBeenCalled();
        expect(game.Moves.Left).toBe(4);
    });

    it('в match-3 свайп отправляет режиму обмен соседних клеток', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        const view = createBoardView();
        const controller = new GameController(game, view, createBoostersView(), createLogger());
        controller.Start();
        setBoard(game.Board, swipeBoard());

        controller.OnSwipe(Cell.Create(0, 0), Cell.Create(1, 0));

        expect(view.PlaySteps).toHaveBeenCalledTimes(1);
        expect(view.PlayInvalid).not.toHaveBeenCalled();
        const steps = (view.PlaySteps.mock.calls[0] as unknown as [ITurnStep[]])[0];
        expect(steps[0].Type).toBe(TurnStepType.Swap);
        expect(steps[1].Type).toBe(TurnStepType.Blast);
        expect(game.Moves.Left).toBe(4);
    });

    it('в match-3 отклонённый обмен анимируется как отказ и не тратит ход', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        const view = createBoardView();
        const controller = new GameController(game, view, createBoostersView(), createLogger());
        controller.Start();
        setBoard(game.Board, checkerboard());

        controller.OnSwipe(Cell.Create(0, 0), Cell.Create(0, 1));

        expect(view.PlayInvalid).toHaveBeenCalledWith(Cell.Create(0, 0));
        expect(view.PlaySteps).not.toHaveBeenCalled();
        expect(game.Moves.Left).toBe(5);
    });

    it('клик в match-3 выделяет тайл, повторный клик снимает выделение, несоседний — переносит', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        const view = createBoardView();
        const controller = new GameController(game, view, createBoostersView(), createLogger());
        controller.Start();
        setBoard(game.Board, swipeBoard());

        controller.OnTileClick(Cell.Create(0, 0));
        expect(view.SetSelected).toHaveBeenLastCalledWith(expect.objectContaining({ Row: 0, Col: 0 }));
        expect(view.PlayInvalid).not.toHaveBeenCalled();

        controller.OnTileClick(Cell.Create(0, 0));
        expect(view.SetSelected).toHaveBeenLastCalledWith(null);

        controller.OnTileClick(Cell.Create(0, 0));
        controller.OnTileClick(Cell.Create(2, 2));
        expect(view.SetSelected).toHaveBeenLastCalledWith(expect.objectContaining({ Row: 2, Col: 2 }));
        expect(view.PlaySteps).not.toHaveBeenCalled();
        expect(game.Moves.Left).toBe(5);
    });

    it('в match-3 два клика по соседним тайлам меняют их местами как свайп', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        const view = createBoardView();
        const controller = new GameController(game, view, createBoostersView(), createLogger());
        controller.Start();
        setBoard(game.Board, swipeBoard());

        controller.OnTileClick(Cell.Create(0, 0));
        controller.OnTileClick(Cell.Create(1, 0));

        expect(view.PlaySteps).toHaveBeenCalledTimes(1);
        expect(view.PlayInvalid).not.toHaveBeenCalled();
        const steps = (view.PlaySteps.mock.calls[0] as unknown as [ITurnStep[]])[0];
        expect(steps[0].Type).toBe(TurnStepType.Swap);
        expect(steps[1].Type).toBe(TurnStepType.Blast);
        expect(view.SetSelected).toHaveBeenLastCalledWith(null);
        expect(game.Moves.Left).toBe(4);
    });

    it('в match-3 обмен кликами без линии возвращает тайлы на место и не тратит ход', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        const view = createBoardView();
        const controller = new GameController(game, view, createBoostersView(), createLogger());
        controller.Start();
        setBoard(game.Board, checkerboard());
        const first = game.Board.GetTile(0, 0).Type;
        const second = game.Board.GetTile(0, 1).Type;

        controller.OnTileClick(Cell.Create(0, 0));
        controller.OnTileClick(Cell.Create(0, 1));

        expect(view.PlayInvalid).toHaveBeenCalledWith(Cell.Create(0, 1));
        expect(view.PlaySteps).not.toHaveBeenCalled();
        expect(game.Board.GetTile(0, 0).Type).toBe(first);
        expect(game.Board.GetTile(0, 1).Type).toBe(second);
        expect(game.Moves.Left).toBe(5);
        expect(view.SetSelected).toHaveBeenLastCalledWith(null);
    });

    it('в blast клики остаются кликами: обмен не запускается', () => {
        const game = createGame({ movesLimit: 5, targetScore: 100000 });
        const view = createBoardView();
        const controller = new GameController(game, view, createBoostersView(), createLogger());
        controller.Start();
        setBoard(game.Board, groupOfThree);

        controller.OnTileClick(Cell.Create(4, 4));

        expect(view.PlaySteps).toHaveBeenCalledTimes(1);
        const steps = (view.PlaySteps.mock.calls[0] as unknown as [ITurnStep[]])[0];
        expect(steps.some((step) => step.Type === TurnStepType.Swap)).toBe(false);
        expect(game.Moves.Left).toBe(4);
    });

    it('свайп и клик в match-3 снимают выделение тайла', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        const view = createBoardView();
        const controller = new GameController(game, view, createBoostersView(), createLogger());
        controller.Start();
        setBoard(game.Board, swipeBoard());

        controller.OnTileClick(Cell.Create(3, 3));
        controller.OnSwipe(Cell.Create(0, 0), Cell.Create(1, 0));

        expect(view.SetSelected).toHaveBeenLastCalledWith(null);
    });

    it('отклонённый swipe во время анимации не доходит до режима', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        const view = createBoardView();
        const animation = createDeferred<void>();
        view.PlaySteps.mockReturnValue(animation.promise);
        const controller = new GameController(game, view, createBoostersView(), createLogger());
        controller.Start();
        setBoard(game.Board, swipeBoard());

        controller.OnSwipe(Cell.Create(0, 0), Cell.Create(1, 0));
        controller.OnSwipe(Cell.Create(0, 0), Cell.Create(1, 0));

        expect(view.PlaySteps).toHaveBeenCalledTimes(1);
        animation.resolve();
    });
});
