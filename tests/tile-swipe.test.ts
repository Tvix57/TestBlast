import { TileSwipe } from '../assets/scripts/game/tile/TileSwipe';

describe('TileSwipe: жест тайла без `cc`', () => {
    it('короткое смещение — не свайп: жест считается кликом', () => {
        const swipe = new TileSwipe();
        swipe.Begin(100, 100);

        expect(swipe.Finish(100 + TileSwipe.THRESHOLD - 1, 100)).toBeNull();
        expect(swipe.Started).toBe(false);
    });

    it('ведёт по доминирующей оси и не смешивает оси', () => {
        const horizontal = new TileSwipe();
        horizontal.Begin(100, 100);
        expect(horizontal.Finish(100 + TileSwipe.THRESHOLD + 30, 100 + TileSwipe.THRESHOLD)).toEqual({ dx: 1, dy: 0 });

        const up = new TileSwipe();
        up.Begin(100, 100);
        expect(up.Finish(100, 100 + TileSwipe.THRESHOLD + 5)).toEqual({ dx: 0, dy: 1 });
    });

    it('отдаёт все четыре направления в клетках поля', () => {
        const shifts = [
            { shift: [120, 0], expect: { dx: 1, dy: 0 } },
            { shift: [-120, 0], expect: { dx: -1, dy: 0 } },
            { shift: [0, 120], expect: { dx: 0, dy: 1 } },
            { shift: [0, -120], expect: { dx: 0, dy: -1 } }
        ];

        shifts.forEach(({ shift, expect: direction }) => {
            const swipe = new TileSwipe();
            swipe.Begin(100, 100);
            expect(swipe.Finish(100 + shift[0], 100 + shift[1])).toEqual(direction);
        });
    });

    it('без начала касания и повторный Finish не дают направления дважды', () => {
        const swipe = new TileSwipe();
        expect(swipe.Finish(500, 500)).toBeNull();

        swipe.Begin(100, 100);
        expect(swipe.Finish(0, 100)).toEqual({ dx: -1, dy: 0 });
        expect(swipe.Finish(0, 100)).toBeNull();
    });

    it('Reset забывает начало жеста', () => {
        const swipe = new TileSwipe();
        swipe.Begin(100, 100);
        swipe.Reset();

        expect(swipe.Started).toBe(false);
        expect(swipe.Finish(0, 100)).toBeNull();
    });
});
