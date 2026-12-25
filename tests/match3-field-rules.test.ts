import { TileType } from '../assets/scripts/core/Tile';
import { Match3FieldRules } from '../assets/scripts/core/match3/Match3FieldRules';
import {
    checkerboard, createBoard, createFieldBoard, loadGameConfig, setBoard, withCells
} from './helpers';

describe('Match3FieldRules: линии', () => {
    const config = loadGameConfig();
    const minSize = config.board.minGroupSize;

    it('FindRuns находит горизонтальную линию целиком', () => {
        const board = createBoard(config);
        setBoard(board, withCells(checkerboard(), [[0, 0, 'B'], [0, 1, 'B'], [0, 2, 'B']]));

        const runs = Match3FieldRules.FindRuns(board, minSize);

        expect(runs).toHaveLength(1);
        expect(runs[0].map((cell) => cell.Col)).toEqual([0, 1, 2]);
    });

    it('FindRuns находит вертикальную линию', () => {
        const board = createBoard(config);
        setBoard(board, withCells(checkerboard(), [[2, 4, 'R'], [3, 4, 'R'], [4, 4, 'R']]));

        const runs = Match3FieldRules.FindRuns(board, minSize);

        expect(runs).toHaveLength(1);
        expect(runs[0].map((cell) => cell.Row)).toEqual([2, 3, 4]);
    });

    it('FindRuns не собирает линию через заблокированную ячейку', () => {
        const board = createFieldBoard(['.B.', '.#.', '.B.']);
        setBoard(board, ['.B.', '.#.', '.B.']);

        expect(Match3FieldRules.FindRuns(board, 2)).toEqual([]);
    });

    it('FindRuns не включает супер-тайл в линию', () => {
        const board = createBoard(config);
        setBoard(board, withCells(checkerboard(), [[0, 0, 'B'], [0, 1, 'B'], [0, 2, '1']]));

        expect(Match3FieldRules.FindRuns(board, minSize)).toEqual([]);
    });

    it('FindRuns нормализует минимальный размер линии до двух', () => {
        const board = createBoard(config);
        setBoard(board, withCells(checkerboard(), [[0, 0, 'B'], [0, 1, 'B']]));

        expect(Match3FieldRules.FindRuns(board, 1)).toHaveLength(1);
        expect(Match3FieldRules.FindRuns(board, minSize)).toEqual([]);
    });
});

describe('Match3FieldRules: пробный обмен', () => {
    const config = loadGameConfig();
    const minSize = config.board.minGroupSize;

    it('WouldFormRun видит линию по строке и по столбцу', () => {
        const rowBoard = createBoard(config);
        setBoard(rowBoard, withCells(checkerboard(), [[0, 0, 'B'], [0, 1, 'B']]));
        expect(Match3FieldRules.WouldFormRun(rowBoard, 0, 2, TileType.Blue, minSize)).toBe(true);
        expect(Match3FieldRules.WouldFormRun(rowBoard, 0, 2, TileType.Red, minSize)).toBe(false);

        const columnBoard = createBoard(config);
        setBoard(columnBoard, withCells(checkerboard(), [[0, 0, 'B'], [1, 0, 'B']]));
        expect(Match3FieldRules.WouldFormRun(columnBoard, 2, 0, TileType.Blue, minSize)).toBe(true);
    });

    it('WouldFormRun без типа линии не даёт', () => {
        const board = createBoard(config);
        setBoard(board, withCells(checkerboard(), [[0, 0, 'B'], [0, 1, 'B']]));

        expect(Match3FieldRules.WouldFormRun(board, 0, 2, null, minSize)).toBe(false);
    });

    it('HasPossibleSwap находит обмен, собирающий линию', () => {
        const board = createBoard(config);
        setBoard(board, withCells(checkerboard(), [[0, 2, 'Y'], [0, 3, 'G']]));

        expect(Match3FieldRules.HasPossibleSwap(board, minSize)).toBe(true);
        expect(Match3FieldRules.HasAvailableMove(board, minSize)).toBe(true);
    });

    it('HasPossibleSwap ложно на поле без пар и на поле с заблокированным местом', () => {
        const board = createFieldBoard(['GR']);
        setBoard(board, ['GR']);

        expect(Match3FieldRules.HasPossibleSwap(board, minSize)).toBe(false);
        expect(Match3FieldRules.HasAvailableMove(board, minSize)).toBe(false);

        const fieldBoard = createFieldBoard(['.#.', '###']);
        setBoard(fieldBoard, ['G#G', '###']);

        expect(Match3FieldRules.HasPossibleSwap(fieldBoard, minSize)).toBe(false);
    });
});
