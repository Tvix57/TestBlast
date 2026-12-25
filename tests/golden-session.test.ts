import { BoosterType } from '../assets/scripts/core/BoosterRules';
import { GameMode } from '../assets/scripts/core/GameMode';
import { GameResult } from '../assets/scripts/core/GameResult';
import { TileType } from '../assets/scripts/core/Tile';
import { TurnStepType } from '../assets/scripts/core/turn/TurnStepType';
import { Match3FieldRules } from '../assets/scripts/core/match3/Match3FieldRules';
import {
    checkerboard, colorsOf, createGame, expectedChainPoints, expectedPoints, loadGameConfig, startWithBoard, withCells
} from './helpers';

/**
 * Golden-тесты поведения «как было» до декомпозиции `GameSession`.
 * Фиксируют очки, порядок шагов и побочные эффекты; при рефакторинге не меняются.
 */
describe('Golden: сценарии хода', () => {
    const config = loadGameConfig();

    it('группа из 3 — очки, шаги и списание хода', () => {
        const game = createGame({ movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, withCells(checkerboard(), [[4, 3, 'B'], [4, 4, 'B'], [4, 5, 'B']]));

        const result = game.ClickCell(4, 4);

        expect(result.Accepted).toBe(true);
        expect(result.Steps.slice(0, 3).map((step) => step.Type)).toEqual([
            TurnStepType.Blast, TurnStepType.DropTiles, TurnStepType.Refill
        ]);
        expect(game.Score.Get()).toBe(expectedPoints(config, 3));
        expect(game.Moves.Left).toBe(4);
    });

    it('группа из 5 — тот же порядок шагов, супер-тайл и бонус в очках', () => {
        const game = createGame({ movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, withCells(checkerboard(), [
            [4, 2, 'B'], [4, 3, 'B'], [4, 4, 'B'], [4, 5, 'B'], [4, 6, 'B']
        ]));

        const result = game.ClickCell(4, 4);
        const blast = result.Steps[0] as any;

        expect(result.Accepted).toBe(true);
        expect(result.Steps.slice(0, 3).map((step) => step.Type)).toEqual([
            TurnStepType.Blast, TurnStepType.DropTiles, TurnStepType.Refill
        ]);
        expect(blast.Spawned).toBeTruthy();
        expect(blast.Spawned.Type).toBe(TileType.Bomb);
        expect([blast.Spawned.Cell.Row, blast.Spawned.Cell.Col]).toEqual([4, 4]);
        expect(game.Score.Get()).toBe(expectedChainPoints(config, 5, 5, true));
        expect(game.Moves.Left).toBe(4);
    });

    it('бомба-бустер 5×5 — очки по зоне, заряд тратится, ход нет', () => {
        const game = createGame({ movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, checkerboard());

        const result = game.UseBooster(BoosterType.Bomb, [{ Row: 4, Col: 4, Type: 0, Tile: null }]);

        expect(result.Accepted).toBe(true);
        expect(result.Steps.slice(0, 3).map((step) => step.Type)).toEqual([
            TurnStepType.Blast, TurnStepType.DropTiles, TurnStepType.Refill
        ]);
        const points = 25 * game.Rules.ConfigFile.boosters.filter((item) => item.type === BoosterType.Bomb)[0]
            .effect.scorePerTile;
        expect(game.Score.Get()).toBe(points);
        expect(game.Boosters.GetCount(BoosterType.Bomb)).toBe(2);
        expect(game.Moves.Left).toBe(5);
        expect(result.Result).toBe(GameResult.None);
    });

/**
 * Golden-тесты match-3. Очки и порядок шагов фиксированы, а дозаполнение и каскад
 * проверяются на детерминизм: два матча с одним сидом обязаны дать одно поле.
 */
describe('Golden: сценарии match-3', () => {
    const config = loadGameConfig();

    /** Поле, где обмен (0,0)↔(1,0) собирает линию из трёх в верхней строке. */
    const swapBoard = (): string[] => withCells(checkerboard(), [[0, 2, 'Y'], [0, 3, 'G']]);

    function playSwap() {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000, seed: 7 });
        startWithBoard(game, swapBoard());
        const result = game.SwapCells(game.Board.GetCell(0, 0), game.Board.GetCell(1, 0));
        return { game, result };
    }

    it('свайп собирает линию: шаги, очки за линию и списание хода', () => {
        const { game, result } = playSwap();
        const blast = result.Steps[1] as any;

        expect(result.Accepted).toBe(true);
        expect(result.Steps.slice(0, 4).map((step) => step.Type)).toEqual([
            TurnStepType.Swap, TurnStepType.Blast, TurnStepType.DropTiles, TurnStepType.Refill
        ]);
        expect(blast.Primary).toHaveLength(3);
        expect(blast.Points).toBe(expectedPoints(config, 3));
        expect(game.Moves.Left).toBe(4);
        expect(Match3FieldRules.FindRuns(game.Board, config.board.minGroupSize)).toHaveLength(0);
    });

    it('каскад и дозаполнение детерминированы сидом', () => {
        const first = playSwap();
        const second = playSwap();
        const signature = (run: ReturnType<typeof playSwap>): string => [
            run.result.Steps.map((step) => step.Type).join(','),
            run.game.Score.Get(),
            colorsOf(run.game)
        ].join('|');

        expect(signature(first)).toBe(signature(second));
    });

    it('стартовое поле match-3 детерминировано сидом и без готовых линий', () => {
        const first = createGame({ mode: GameMode.Match3, seed: 5 });
        const second = createGame({ mode: GameMode.Match3, seed: 5 });
        first.Start();
        second.Start();

        expect(colorsOf(first)).toBe(colorsOf(second));
        expect(Match3FieldRules.FindRuns(first.Board, config.board.minGroupSize)).toHaveLength(0);
        expect(Match3FieldRules.HasPossibleSwap(first.Board, config.board.minGroupSize)).toBe(true);
    });
});

});
