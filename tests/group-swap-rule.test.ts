import { Cell } from '../assets/scripts/core/Cell';
import { GameSession } from '../assets/scripts/core/GameSession';
import { Random } from '../assets/scripts/core/Random';
import { SpawnShape } from '../assets/scripts/core/SpawnShape';
import { GroupSwapRule } from '../assets/scripts/core/blast/GroupSwapRule';
import { TurnContext } from '../assets/scripts/core/turn/TurnContext';
import { checkerboard, createGame, startWithBoard, withCells } from './helpers';

/** Контекст хода на живой сессии: правилу нужны доска, минимальный размер группы и правила. */
function contextOf(game: GameSession): TurnContext {
    return new TurnContext({
        Board: game.Board,
        TurnRules: {
            Score: game.Config.score,
            MinGroupSize: game.Config.board.minGroupSize,
            ShuffleAttempts: game.Config.shuffle.maxAttempts
        },
        Rules: game.Rules,
        Score: game.Score,
        Moves: game.Moves,
        Boosters: game.Boosters,
        Hooks: game,
        Random: new Random()
    });
}

/** Правило blast на подготовленном поле: матрица — `startWithBoard`. */
function ruleOn(matrix: string[]): GroupSwapRule {
    const game = createGame({ targetScore: 100000 });
    startWithBoard(game, matrix);
    return new GroupSwapRule(contextOf(game));
}

describe('GroupSwapRule: совпадения после обмена', () => {
    it('сливает группы двух клеток и предлагает спавн во второй клетке', () => {
        const rule = ruleOn(withCells(checkerboard(), [
            [1, 1, 'B'], [1, 2, 'B'], [1, 3, 'B'], [2, 3, 'B'], [3, 3, 'B'],
            [6, 6, 'R'], [6, 7, 'R'], [6, 8, 'R'], [7, 8, 'R'], [8, 8, 'R']
        ]));
        const first = Cell.Create(1, 1);
        const second = Cell.Create(6, 6);

        const matched = rule.Collect(first, second);

        expect(matched.Cells).toHaveLength(10);
        expect(matched.LargestSize).toBe(5);
        expect(matched.LargestCells[0]).toEqual(expect.objectContaining({ Row: 1, Col: 1 }));
        expect(matched.SpawnPreference).toBe(second);
        expect(matched.Shape).toBe(SpawnShape.Group);
    });

    it('большая группа второй клетки задаёт LargestCells', () => {
        const rule = ruleOn(withCells(checkerboard(), [
            [1, 1, 'B'], [1, 2, 'B'], [1, 3, 'B'],
            [6, 5, 'R'], [6, 6, 'R'], [6, 7, 'R'], [6, 8, 'R'], [7, 8, 'R'], [8, 8, 'R']
        ]));
        const second = Cell.Create(6, 6);

        const matched = rule.Collect(Cell.Create(1, 1), second);

        expect(matched.Cells).toHaveLength(9);
        expect(matched.LargestSize).toBe(6);
        expect(matched.LargestCells[0]).toEqual(expect.objectContaining({ Row: 6, Col: 6 }));
        expect(matched.SpawnPreference).toBe(second);
    });

    it('клетки одной группы не дублируются', () => {
        const rule = ruleOn(withCells(checkerboard(), [
            [1, 1, 'B'], [1, 2, 'B'], [1, 3, 'B'], [2, 3, 'B'], [3, 3, 'B']
        ]));

        const matched = rule.Collect(Cell.Create(1, 1), Cell.Create(2, 3));

        expect(matched.Cells).toHaveLength(5);
        expect(matched.LargestSize).toBe(5);
        expect(matched.LargestCells).toHaveLength(5);
    });

    it('группа меньше minGroupSize совпадением не считается', () => {
        const rule = ruleOn(withCells(checkerboard(), [
            [1, 1, 'B'], [1, 2, 'B'],
            [6, 6, 'R'], [6, 7, 'R']
        ]));

        const matched = rule.Collect(Cell.Create(1, 1), Cell.Create(6, 6));

        expect(matched.Cells).toEqual([]);
        expect(matched.LargestSize).toBe(0);
        expect(matched.LargestCells).toEqual([]);
    });

    it('пустая клетка не ломает сбор совпадений', () => {
        const rule = ruleOn(withCells(checkerboard(), [[1, 1, '.']]));

        const matched = rule.Collect(Cell.Create(1, 1), Cell.Create(6, 6));

        expect(matched.Cells).toEqual([]);
        expect(matched.LargestSize).toBe(0);
    });

    it('каскада у blast нет: Continue ничего не добавляет', () => {
        const rule = ruleOn(checkerboard());
        const steps: any[] = [];

        rule.Continue(steps);

        expect(steps).toEqual([]);
    });
});
