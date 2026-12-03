import { BoosterTargeting, BoosterType } from '../assets/scripts/core/BoosterRules';
import { Cell } from '../assets/scripts/core/Cell';
import { GameMode } from '../assets/scripts/core/GameMode';
import { TileType } from '../assets/scripts/core/Tile';
import { IBlastStep } from '../assets/scripts/core/turn/TurnResult';
import { TurnStepType } from '../assets/scripts/core/turn/TurnStepType';
import { Match3FieldRules } from '../assets/scripts/core/match3/Match3FieldRules';
import {
    checkerboard, createGame, expectedChainPoints, expectedPoints, loadBoosterConfig, loadGameConfig, setBoard,
    startWithBoard, withCells
} from './helpers';

const config = loadGameConfig();
const boosterConfig = loadBoosterConfig();

/** Подпись режима для названий тестов. */
function modeName(mode: GameMode): string {
    return mode === GameMode.Match3 ? 'match-3' : 'blast';
}

describe('Бустеры match-3: парный бустер по линиям', () => {
    const teleport = boosterConfig.boosters.find((item) => item.type === BoosterType.Teleport);

    it('обмен, собирающий линию, сжигает её и продолжает каскадом', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, withCells(checkerboard(), [[0, 1, 'R'], [0, 2, 'R'], [2, 2, 'R']]));

        const result = game.UseBooster(BoosterType.Teleport, [Cell.Create(0, 0), Cell.Create(2, 2)]);
        const blast = result.Steps[1] as IBlastStep;

        expect(result.Accepted).toBe(true);
        expect(result.Steps.slice(0, 4).map((step) => step.Type)).toEqual([
            TurnStepType.Swap, TurnStepType.Blast, TurnStepType.DropTiles, TurnStepType.Refill
        ]);
        expect(blast.Primary).toHaveLength(3);
        expect(blast.Points).toBe(expectedChainPoints(config, 3, 3, false));
        expect(game.Score.Get()).toBeGreaterThanOrEqual(expectedChainPoints(config, 3, 3, false));
        expect(game.Boosters.GetCount(BoosterType.Teleport)).toBe(teleport.charges - 1);
        expect(game.Moves.Left).toBe(5);
        expect(Match3FieldRules.FindRuns(game.Board, config.board.minGroupSize)).toHaveLength(0);
    });

    it('обмен без линии в match-3 остаётся только обменом: ход и очки на месте', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, checkerboard());

        const result = game.UseBooster(BoosterType.Teleport, [Cell.Create(0, 0), Cell.Create(0, 2)]);

        expect(result.Accepted).toBe(true);
        expect(result.Steps.map((step) => step.Type)).toEqual([TurnStepType.Swap]);
        expect(game.Score.Get()).toBe(0);
        expect(game.Boosters.GetCount(BoosterType.Teleport)).toBe(teleport.charges - 1);
        expect(game.Moves.Left).toBe(5);
    });

    it('линия из 4 после обмена оставляет супер-тайл по направлению линии', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, withCells(checkerboard(), [
            [0, 0, 'R'], [0, 1, 'R'], [0, 3, 'R'], [4, 2, 'R']
        ]));

        const blast = game.UseBooster(BoosterType.Teleport, [
            Cell.Create(0, 2), Cell.Create(4, 2)
        ]).Steps[1] as IBlastStep;

        expect(blast.Primary).toHaveLength(4);
        expect(blast.Spawned.Type).toBe(TileType.HorizontalBlast);
        expect(blast.Points).toBe(expectedChainPoints(config, 4, 4, true));
    });
});


describe('Бустеры match-3: бустер по клетке и каскад после него', () => {
    const bomb = boosterConfig.boosters.find((item) => item.type === BoosterType.Bomb);

    /** Дозаполнение с линией в первой итерации: так каскад после бустера проверяется детерминированно. */
    function refillWithLineOnce(game: ReturnType<typeof createGame>): void {
        let refills = 0;
        jest.spyOn(game.Board, 'Refill').mockImplementation(() => {
            refills++;
            setBoard(game.Board, refills === 1
                ? withCells(checkerboard(), [[0, 0, 'B'], [0, 1, 'B'], [0, 2, 'B']])
                : checkerboard());
            return [];
        });
    }

    it('бомба снимает зону, дозаполняет поле и не оставляет линий', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, checkerboard());

        const result = game.UseBooster(BoosterType.Bomb, [Cell.Create(4, 4)]);

        expect(result.Accepted).toBe(true);
        expect(result.Steps.slice(0, 3).map((step) => step.Type)).toEqual([
            TurnStepType.Blast, TurnStepType.DropTiles, TurnStepType.Refill
        ]);
        expect((result.Steps[0] as IBlastStep).Primary).toHaveLength(25);
        expect(game.Score.Get()).toBeGreaterThanOrEqual(25 * bomb.effect.scorePerTile);
        expect(game.Boosters.GetCount(BoosterType.Bomb)).toBe(bomb.charges - 1);
        expect(game.Moves.Left).toBe(5);
        expect(Match3FieldRules.FindRuns(game.Board, config.board.minGroupSize)).toHaveLength(0);
    });

    it('каскад после бустера доигрывает линии, собравшиеся при дозаполнении', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, checkerboard());
        refillWithLineOnce(game);

        const result = game.UseBooster(BoosterType.Bomb, [Cell.Create(4, 4)]);
        const types = result.Steps.map((step) => step.Type);

        expect(types).toEqual([
            TurnStepType.Blast, TurnStepType.DropTiles, TurnStepType.Refill,
            TurnStepType.Blast, TurnStepType.DropTiles, TurnStepType.Refill
        ]);
        expect((result.Steps[3] as IBlastStep).Primary).toHaveLength(3);
        expect(game.Moves.Left).toBe(5);
        expect(game.Moves.Made).toBe(0);
        expect(Match3FieldRules.FindRuns(game.Board, config.board.minGroupSize)).toHaveLength(0);
    });

    it('каскад после бустера не списывает второй заряд', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, checkerboard());
        refillWithLineOnce(game);

        game.UseBooster(BoosterType.Bomb, [Cell.Create(4, 4)]);

        expect(game.Boosters.GetCount(BoosterType.Bomb)).toBe(bomb.charges - 1);
    });
});


describe('Бустеры: одна механика в обоих режимах', () => {
    [GameMode.Blast, GameMode.Match3].forEach((mode) => {
        it(modeName(mode) + ': каждый бустер из конфига срабатывает по своим целям', () => {
            boosterConfig.boosters.forEach((booster) => {
                const game = createGame({ mode, movesLimit: 5, targetScore: 100000 });
                startWithBoard(game, checkerboard());
                const targets = booster.targeting === BoosterTargeting.Pair
                    ? [Cell.Create(0, 0), Cell.Create(0, 2)]
                    : [Cell.Create(4, 4)];

                const result = game.UseBooster(booster.type, targets);

                expect(result.Accepted).toBe(true);
                expect(game.Boosters.GetCount(booster.type)).toBe(booster.charges - 1);
                expect(game.Moves.Left).toBe(5);
                if (booster.targeting === BoosterTargeting.Pair) {
                    expect(result.Steps.map((step) => step.Type)).toEqual([TurnStepType.Swap]);
                    expect(game.Score.Get()).toBe(0);
                } else {
                    expect(result.Steps[0].Type).toBe(TurnStepType.Blast);
                    expect(game.Score.Get()).toBeGreaterThan(0);
                }
            });
        });
    });

    it('очки парного бустера в match-3 считаются той же формулой, что и в blast', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, withCells(checkerboard(), [[0, 1, 'R'], [0, 2, 'R'], [2, 2, 'R']]));

        const blast = game.UseBooster(BoosterType.Teleport, [
            Cell.Create(0, 0), Cell.Create(2, 2)
        ]).Steps[1] as IBlastStep;

        expect(blast.Points).toBe(expectedPoints(config, 3));
    });

    it('в blast линия из 4 после бустера супер-тайл не оставляет', () => {
        const game = createGame({ movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, withCells(checkerboard(), [
            [0, 0, 'R'], [0, 1, 'R'], [0, 3, 'R'], [4, 2, 'R']
        ]));

        const blast = game.UseBooster(BoosterType.Teleport, [
            Cell.Create(0, 2), Cell.Create(4, 2)
        ]).Steps[1] as IBlastStep;

        expect(blast.Primary).toHaveLength(4);
        expect(blast.Spawned).toBeNull();
    });
});
