import { GameResult, GameState } from '../assets/scripts/core/GameResult';
import { checkerboard, createClock, createGame, startWithBoard, withCells } from './helpers';

const groupOfThree = withCells(checkerboard(), [[4, 3, 'B'], [4, 4, 'B'], [4, 5, 'B']]);

/**
 * Матрица переходов жизненного цикла матча на публичном API `GameSession`.
 * Тест фиксирует наблюдаемое поведение (State, Result, ходы, время), а не внутреннее
 * поле паузы: при переносе состояний в отдельную машину переходов он остаётся валидным.
 */
describe('Состояния сессии: матрица переходов', () => {
    it('новая сессия ждёт старта и не реагирует на управление матчем', () => {
        const game = createGame({ movesLimit: 5, timeLimitSeconds: 60 });

        expect(game.State).toBe(GameState.Waiting);
        expect(game.IsFinished).toBe(false);
        expect(game.Result).toBe(GameResult.None);

        game.Pause();
        game.Resume();
        game.ExpireTimer();

        expect(game.State).toBe(GameState.Waiting);
        expect(game.Result).toBe(GameResult.None);
        expect(game.ClickCell(0, 0).Accepted).toBe(false);
        expect(game.State).toBe(GameState.Waiting);
    });

    it('Start переводит сессию в Playing и снимает прошлый исход', () => {
        const game = createGame({ targetScore: 30, movesLimit: 5, timeLimitSeconds: 60 });
        startWithBoard(game, groupOfThree);
        game.ClickCell(4, 4);
        expect(game.State).toBe(GameState.Finished);
        expect(game.Result).toBe(GameResult.Win);

        game.Start();

        expect(game.State).toBe(GameState.Playing);
        expect(game.IsFinished).toBe(false);
        expect(game.Result).toBe(GameResult.None);
    });

    it('пауза не меняет публичное состояние: State остаётся Playing, ходы и время стоят', () => {
        const clock = createClock();
        const game = createGame({ movesLimit: 5, targetScore: 100000, timeLimitSeconds: 60, clock: clock.source });
        startWithBoard(game, groupOfThree);
        clock.advance(10);
        const remaining = game.Timer.Remaining;

        game.Pause();
        clock.advance(10);

        expect(game.State).toBe(GameState.Playing);
        expect(game.Timer.Remaining).toBe(remaining);
        expect(game.ClickCell(4, 4).Accepted).toBe(false);
        expect(game.Moves.Left).toBe(5);

        game.Resume();
        clock.advance(5);

        expect(game.State).toBe(GameState.Playing);
        expect(game.Timer.Remaining).toBeCloseTo(remaining - 5, 6);
        expect(game.ClickCell(4, 4).Accepted).toBe(true);
        expect(game.Moves.Left).toBe(4);
    });

    it('повторная пауза не удваивает остановку, Resume без паузы не сдвигает время', () => {
        const clock = createClock();
        const game = createGame({ targetScore: 100000, timeLimitSeconds: 60, clock: clock.source });
        startWithBoard(game, groupOfThree);
        clock.advance(10);

        game.Pause();
        game.Pause();
        clock.advance(10);
        expect(game.Timer.Remaining).toBeCloseTo(50, 6);

        game.Resume();
        game.Resume();
        clock.advance(4);
        expect(game.Timer.Remaining).toBeCloseTo(46, 6);
        expect(game.State).toBe(GameState.Playing);
    });

    it('отказ стратегии не меняет состояние сессии', () => {
        const game = createGame({ movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, checkerboard());

        const outcome = game.ClickCell(0, 0);

        expect(outcome.Accepted).toBe(false);
        expect(outcome.Steps).toEqual([]);
        expect(game.State).toBe(GameState.Playing);
        expect(game.Result).toBe(GameResult.None);
        expect(game.Moves.Left).toBe(5);
    });

    it('финал терминален: пауза, Resume, таймер и ходы исход не меняют', () => {
        const clock = createClock();
        const game = createGame({ targetScore: 30, movesLimit: 5, timeLimitSeconds: 60, clock: clock.source });
        startWithBoard(game, groupOfThree);

        game.ClickCell(4, 4);
        expect(game.State).toBe(GameState.Finished);
        expect(game.Result).toBe(GameResult.Win);
        const movesLeft = game.Moves.Left;

        game.Pause();
        game.Resume();
        clock.advance(10);
        game.ExpireTimer();

        expect(game.State).toBe(GameState.Finished);
        expect(game.Result).toBe(GameResult.Win);
        expect(game.CheckEndGame()).toBe(GameResult.Win);
        expect(game.ClickCell(0, 0).Accepted).toBe(false);
        expect(game.Moves.Left).toBe(movesLeft);
    });

    it('истёкшее время завершает матч только из Playing: на паузе исход ждёт Resume', () => {
        const clock = createClock();
        const game = createGame({ targetScore: 100000, timeLimitSeconds: 60, clock: clock.source });
        startWithBoard(game, checkerboard());

        game.Pause();
        clock.advance(61);
        game.ExpireTimer();

        expect(game.State).toBe(GameState.Playing);
        expect(game.Timer.IsExpired).toBe(false);

        game.Resume();
        clock.advance(61);
        game.ExpireTimer();

        expect(game.State).toBe(GameState.Finished);
        expect(game.Result).toBe(GameResult.Lose);
        expect(game.Timer.Remaining).toBe(0);
    });

    it('ResolveTurnEnd без исхода оставляет матч в Playing', () => {
        const game = createGame({ targetScore: 100000, movesLimit: 5 });
        startWithBoard(game, groupOfThree);

        game.ResolveTurnEnd([]);

        expect(game.State).toBe(GameState.Playing);
        expect(game.Result).toBe(GameResult.None);
    });
});
