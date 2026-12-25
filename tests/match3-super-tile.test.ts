import { Cell } from '../assets/scripts/core/Cell';
import { GameMode } from '../assets/scripts/core/GameMode';
import { TileType } from '../assets/scripts/core/Tile';
import { IBlastStep } from '../assets/scripts/core/turn/TurnResult';
import { checkerboard, createGame, expectedChainPoints, loadGameConfig, startWithBoard, withCells } from './helpers';

const config = loadGameConfig();
const PALETTE = ['B', 'R', 'G', 'Y', 'P'];

/**
 * Поле без линий и без одинаковых соседей: пять цветов по диагонали.
 * Нужно там, где каждая лишняя линия ломает сценарий: шахматка из двух цветов
 * при обмене легко собирает вторую линию рядом с подготовленной.
 */
function quietBoard(rows: number = 9, cols: number = 9): string[] {
    const lines: string[] = [];
    for (let row = 0; row < rows; row++) {
        let line = '';
        for (let col = 0; col < cols; col++) {
            line += PALETTE[(row + col) % PALETTE.length];
        }
        lines.push(line);
    }
    return lines;
}

/**
 * Поля ниже собраны так, чтобы линия появлялась только после обмена:
 * до свайпа готовых линий нет, иначе каскад снял бы их раньше проверки.
 */
describe('Супер-тайлы match-3: форма линии', () => {
    it('горизонтальная линия из 4 оставляет горизонтальный бласт', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, withCells(quietBoard(), [
            [0, 1, 'B'], [0, 3, 'B'], [1, 2, 'B']
        ]));

        const blast = game.SwapCells(Cell.Create(0, 2), Cell.Create(1, 2)).Steps[1] as IBlastStep;

        expect(blast.Primary).toHaveLength(4);
        expect(blast.Spawned.Type).toBe(TileType.HorizontalBlast);
        expect(blast.Points).toBe(expectedChainPoints(config, 4, 4, true));
    });

    it('вертикальная линия из 4 оставляет вертикальный бласт', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, withCells(quietBoard(), [
            [1, 0, 'B'], [3, 0, 'B'], [2, 1, 'B']
        ]));

        const blast = game.SwapCells(Cell.Create(2, 0), Cell.Create(2, 1)).Steps[1] as IBlastStep;

        expect(blast.Primary).toHaveLength(4);
        expect(blast.Spawned.Type).toBe(TileType.VerticalBlast);
    });

    it('пересечение линий (L) оставляет бомбу в клетке пересечения', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, withCells(quietBoard(), [
            [7, 2, 'B'], [7, 3, 'B'], [7, 5, 'B'], [6, 4, 'B'], [8, 4, 'B']
        ]));

        const blast = game.SwapCells(Cell.Create(7, 4), Cell.Create(7, 5)).Steps[1] as IBlastStep;

        expect(blast.Primary).toHaveLength(5);
        expect(blast.Spawned.Type).toBe(TileType.Bomb);
        expect(blast.Spawned.Cell).toEqual(expect.objectContaining({ Row: 7, Col: 4 }));
        expect(blast.Points).toBe(expectedChainPoints(config, 5, 3, true));
    });

    it('линия из 5 остаётся бомбой: побеждает правило с большим порогом', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, withCells(quietBoard(), [
            [4, 0, 'B'], [4, 3, 'B'], [4, 4, 'B'], [3, 2, 'B']
        ]));

        const blast = game.SwapCells(Cell.Create(4, 2), Cell.Create(3, 2)).Steps[1] as IBlastStep;

        expect(blast.Primary).toHaveLength(5);
        expect(blast.Spawned.Type).toBe(TileType.Bomb);
        expect(blast.Points).toBe(expectedChainPoints(config, 5, 5, true));
    });

    it('линия из 3 супер-тайл не оставляет', () => {
        const game = createGame({ mode: GameMode.Match3, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, withCells(quietBoard(), [[0, 1, 'B'], [1, 2, 'B']]));

        const blast = game.SwapCells(Cell.Create(0, 2), Cell.Create(1, 2)).Steps[1] as IBlastStep;

        expect(blast.Primary).toHaveLength(3);
        expect(blast.Spawned).toBeNull();
        expect(blast.Points).toBe(expectedChainPoints(config, 3, 3, false));
    });

    it('в blast линия из 4 по-прежнему не даёт супер-тайл: там форма — группа', () => {
        const game = createGame({ movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, withCells(checkerboard(), [[0, 0, 'R'], [0, 1, 'R'], [0, 2, 'R'], [0, 3, 'R']]));

        const blast = game.ClickCell(0, 1).Steps[0] as IBlastStep;

        expect(blast.Primary).toHaveLength(4);
        expect(blast.Spawned).toBeNull();
    });
});
