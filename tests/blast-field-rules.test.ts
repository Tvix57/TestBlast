import { TileType } from '../assets/scripts/core/Tile';
import { BlastFieldRules } from '../assets/scripts/core/blast/BlastFieldRules';
import {
    checkerboard, createBoard, createFieldBoard, loadGameConfig, setBoard, withCells
} from './helpers';

describe('BlastFieldRules: поиск группы', () => {
    const config = loadGameConfig();

    it('FindGroup собирает крест из 5 тайлов одного цвета', () => {
        const board = createBoard(config);
        setBoard(board, withCells(checkerboard(), [
            [4, 4, 'B'], [3, 4, 'B'], [5, 4, 'B'], [4, 3, 'B'], [4, 5, 'B']
        ]));
        const group = BlastFieldRules.FindGroup(board, 4, 4);
        expect(group).toHaveLength(5);
        expect(group).toContainEqual(expect.objectContaining({ Row: 3, Col: 4 }));
        expect(group).toContainEqual(expect.objectContaining({ Row: 5, Col: 4 }));
    });

    it('FindGroup на одиночном тайле возвращает одну клетку', () => {
        const board = createBoard(config);
        setBoard(board, checkerboard());
        expect(BlastFieldRules.FindGroup(board, 4, 4)).toHaveLength(1);
    });

    it('FindGroup не смешивает разные цвета', () => {
        const board = createBoard(config);
        setBoard(board, withCells(checkerboard(), [
            [0, 0, 'B'], [0, 1, 'B'], [1, 0, 'R'], [1, 1, 'R']
        ]));
        expect(BlastFieldRules.FindGroup(board, 0, 0)).toHaveLength(2);
        expect(BlastFieldRules.FindGroup(board, 1, 0)).toHaveLength(2);
    });

    it('FindGroup на пустой клетке и за границами возвращает пустой список', () => {
        const board = createBoard(config);
        setBoard(board, checkerboard());
        board.SetTile(0, 0, null);

        expect(BlastFieldRules.FindGroup(board, 0, 0)).toEqual([]);
        expect(BlastFieldRules.FindGroup(board, -1, 0)).toEqual([]);
        expect(BlastFieldRules.FindGroup(board, 0, config.board.columns)).toEqual([]);
    });

    it('группа не собирается через заблокированную ячейку', () => {
        const board = createFieldBoard(['.#.', '###']);
        setBoard(board, ['G#G', '###']);

        expect(BlastFieldRules.FindGroup(board, 0, 0)).toHaveLength(1);
        expect(BlastFieldRules.FindGroup(board, 0, 2)).toHaveLength(1);
        expect(BlastFieldRules.HasAvailableMove(board, 2)).toBe(false);
    });
});

describe('BlastFieldRules: доступность хода', () => {
    const config = loadGameConfig();

    it('HasAvailableMove учитывает minGroupSize', () => {
        const board = createBoard(config);
        setBoard(board, checkerboard());
        expect(BlastFieldRules.HasAvailableMove(board, 2)).toBe(false);
        board.SetTile(0, 0, board.CreateTile(TileType.Red));
        board.SetTile(0, 1, board.CreateTile(TileType.Red));
        expect(BlastFieldRules.HasAvailableMove(board, 2)).toBe(true);
        expect(BlastFieldRules.HasAvailableMove(board, 3)).toBe(false);
    });

    it('HasClickableSuper различает супер-тайл и обычные цвета', () => {
        const board = createBoard(config);
        setBoard(board, checkerboard());

        expect(BlastFieldRules.HasClickableSuper(board)).toBe(false);

        board.SetTile(0, 0, board.CreateTile(TileType.Bomb));

        expect(BlastFieldRules.HasClickableSuper(board)).toBe(true);
        expect(BlastFieldRules.HasAvailableMove(board, config.board.minGroupSize)).toBe(true);
    });

    it('HasAvailableMove учитывает и цветную группу', () => {
        const board = createBoard(config);
        setBoard(board, withCells(checkerboard(), [[4, 3, 'B'], [4, 4, 'B'], [4, 5, 'B']]));

        expect(BlastFieldRules.HasClickableSuper(board)).toBe(false);
        expect(BlastFieldRules.HasAvailableMove(board, config.board.minGroupSize)).toBe(true);
    });

    it('HasAvailableMove ложно на шахматке без групп и суперов', () => {
        const board = createBoard(config);
        setBoard(board, checkerboard());

        expect(BlastFieldRules.HasAvailableMove(board, config.board.minGroupSize)).toBe(false);
    });
});
