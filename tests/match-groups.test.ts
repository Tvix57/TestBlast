import { Cell, ICell } from '../assets/scripts/core/Cell';
import { MatchGroups } from '../assets/scripts/core/turn/MatchGroups';

/** Клетка доски: слиянию нужны только координаты. */
function cell(row: number, col: number): ICell {
    return Cell.Create(row, col);
}

describe('MatchGroups: слияние групп совпадений', () => {
    it('пустой набор групп не даёт совпадений', () => {
        const merged = MatchGroups.Merge([], 9);

        expect(merged.Cells).toEqual([]);
        expect(merged.LargestSize).toBe(0);
        expect(merged.LargestCells).toEqual([]);
    });

    it('пустые и отсутствующие группы пропускаются', () => {
        const merged = MatchGroups.Merge([[], null, [cell(0, 0)]], 9);

        expect(merged.Cells).toHaveLength(1);
        expect(merged.LargestSize).toBe(1);
    });

    it('пересекающиеся группы не дублируют клетки', () => {
        const shared = cell(0, 1);

        const merged = MatchGroups.Merge([[cell(0, 0), shared], [shared, cell(1, 1)]], 9);

        expect(merged.Cells).toHaveLength(3);
        expect(merged.LargestSize).toBe(2);
    });

    it('самая большая группа задаёт LargestCells, при равенстве остаётся первая', () => {
        const first = [cell(0, 0), cell(0, 1)];
        const second = [cell(5, 5), cell(5, 6), cell(5, 7)];

        const merged = MatchGroups.Merge([first, second], 9);

        expect(merged.LargestSize).toBe(3);
        expect(merged.LargestCells).toBe(second);
        expect(MatchGroups.Merge([second, first], 9).LargestCells).toBe(second);
        expect(MatchGroups.Merge([first, [cell(2, 2), cell(2, 3)]], 9).LargestCells).toBe(first);
    });
});
