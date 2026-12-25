import { Cell } from '../assets/scripts/core/Cell';
import { GameMode } from '../assets/scripts/core/GameMode';
import { ITurnStep } from '../assets/scripts/core/turn/TurnResult';
import { TurnStepType } from '../assets/scripts/core/turn/TurnStepType';
import { Match3FieldRules } from '../assets/scripts/core/match3/Match3FieldRules';
import {
    checkerboard, countTiles, createGame, expectedPoints, loadGameConfig, startWithBoard, withCells
} from './helpers';

/**
 * Поле для обмена, собирающего линию: `(0,0)` меняется с `(1,0)`, и в строке 0
 * появляется три жёлтых тайла. До обмена линий на поле нет.
 */
const swapBoard = (): string[] => withCells(checkerboard(), [[0, 2, 'Y'], [0, 3, 'G']]);

describe('Game: обмен и каскад в match-3', () => {
    const config = loadGameConfig();
    const minSize = config.board.minGroupSize;

    it('стартовое поле без готовых линий, но с возможным обменом', () => {
        const game = createGame({ mode: GameMode.Match3 });

        game.Start();

        expect(Match3FieldRules.FindRuns(game.Board, minSize)).toHaveLength(0);
        expect(Match3FieldRules.HasPossibleSwap(game.Board, minSize)).toBe(true);
        expect(game.Resolver.HasAvailableMove()).toBe(true);
        expect(countTiles(game.Board)).toBe(game.Board.Rows * game.Board.Columns);
    });

    it('обмен, собирающий линию, снимает её, начисляет очки и тратит ход', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, swapBoard());

        const result = game.SwapCells(Cell.Create(0, 0), Cell.Create(1, 0));
        const blast = result.Steps[1] as any;

        expect(result.Accepted).toBe(true);
        expect(result.Steps[0].Type).toBe(TurnStepType.Swap);
        expect(blast.Type).toBe(TurnStepType.Blast);
        expect(blast.Primary).toHaveLength(3);
        expect(blast.Primary).toEqual(expect.arrayContaining([
            expect.objectContaining({ Row: 0, Col: 0 }),
            expect.objectContaining({ Row: 0, Col: 1 }),
            expect.objectContaining({ Row: 0, Col: 2 })
        ]));
        expect(blast.Points).toBe(expectedPoints(config, 3));
        expect(game.Score.Get()).toBeGreaterThanOrEqual(expectedPoints(config, 3));
        expect(game.Moves.Left).toBe(4);
    });

    it('после хода каскад доводит поле: падение, рефилл и ни одной линии', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, swapBoard());

        const result = game.SwapCells(Cell.Create(0, 0), Cell.Create(1, 0));
        const types = result.Steps.map((step) => step.Type);

        expect(types.slice(0, 4)).toEqual([
            TurnStepType.Swap, TurnStepType.Blast, TurnStepType.DropTiles, TurnStepType.Refill
        ]);
        expect(Match3FieldRules.FindRuns(game.Board, minSize)).toHaveLength(0);
        expect(countTiles(game.Board)).toBe(game.Board.Rows * game.Board.Columns);
    });

    it('обмен без линии отклоняется: тайлы на месте, ход не тратится', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, checkerboard());
        const first = game.Board.GetCell(0, 0);
        const second = game.Board.GetCell(0, 1);
        const firstType = first.Tile.Type;
        const secondType = second.Tile.Type;

        const result = game.SwapCells(first, second);

        expect(result.Accepted).toBe(false);
        expect(result.Steps).toHaveLength(0);
        expect(game.Board.GetTile(0, 0).Type).toBe(firstType);
        expect(game.Board.GetTile(0, 1).Type).toBe(secondType);
        expect(game.Score.Get()).toBe(0);
        expect(game.Moves.Left).toBe(5);
    });

    it('меняются только соседние клетки: далёкая пара и диагональ отклоняются', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5 });
        startWithBoard(game, swapBoard());

        expect(game.SwapCells(Cell.Create(0, 0), Cell.Create(2, 2)).Accepted).toBe(false);
        expect(game.SwapCells(Cell.Create(0, 0), Cell.Create(1, 1)).Accepted).toBe(false);
        expect(game.Moves.Left).toBe(5);
    });

    it('клик по тайлу в match-3 ничего не снимает', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, swapBoard());

        expect(game.ClickCell(0, 1).Accepted).toBe(false);
        expect(game.Score.Get()).toBe(0);
        expect(game.Moves.Left).toBe(5);
    });

    it('перемешивание match-3 отдаёт шаг Shuffle и поле без линий', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5 });
        startWithBoard(game, withCells(checkerboard(), [[0, 0, 'G'], [0, 1, 'G'], [0, 2, 'G']]));
        expect(Match3FieldRules.FindRuns(game.Board, minSize).length).toBeGreaterThan(0);

        const steps: ITurnStep[] = [];

        expect(game.Resolver.TryShuffle(steps)).toBe(true);
        expect(steps[0].Type).toBe(TurnStepType.Shuffle);
        expect(Match3FieldRules.FindRuns(game.Board, minSize)).toHaveLength(0);
        expect(Match3FieldRules.HasPossibleSwap(game.Board, minSize)).toBe(true);
    });

    it('blast по-прежнему ждёт связную группу, а не линию', () => {
        const game = createGame({ movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, withCells(checkerboard(), [[0, 0, 'B'], [1, 1, 'B']]));

        expect(game.SwapCells(Cell.Create(0, 0), Cell.Create(1, 1)).Accepted).toBe(false);
        expect(Match3FieldRules.FindRuns(game.Board, minSize)).toHaveLength(0);
    });
});
