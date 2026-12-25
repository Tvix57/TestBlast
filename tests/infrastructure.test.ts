import { Cell, CeilType } from '../assets/scripts/core/Cell';
import { AbstractDispatcher, Dispatcher } from '../assets/scripts/core/Dispatcher';
import { Tile, TileType } from '../assets/scripts/core/Tile';
import { createRandom } from './helpers';

describe('Cell и Tile', () => {
    it('Cell.Create собирает координату и тип, Cell.Same сравнивает по значению', () => {
        const cell = Cell.Create(2, 5);

        expect(cell).toEqual({ Row: 2, Col: 5, Type: CeilType.Normal, Tile: null });
        expect(Cell.Same(cell, Cell.Create(2, 5))).toBe(true);
        expect(Cell.Same(cell, Cell.Create(5, 2))).toBe(false);
    });

    it('Cell.IsNeighbor пускает только ортогональных соседей', () => {
        const cell = Cell.Create(2, 5);

        expect(Cell.IsNeighbor(cell, Cell.Create(2, 6))).toBe(true);
        expect(Cell.IsNeighbor(cell, Cell.Create(2, 4))).toBe(true);
        expect(Cell.IsNeighbor(cell, Cell.Create(3, 5))).toBe(true);
        expect(Cell.IsNeighbor(cell, Cell.Create(1, 5))).toBe(true);
        expect(Cell.IsNeighbor(Cell.Create(3, 5), cell)).toBe(true);
        expect(Cell.IsNeighbor(cell, Cell.Create(3, 6))).toBe(false);
        expect(Cell.IsNeighbor(cell, Cell.Create(2, 5))).toBe(false);
        expect(Cell.IsNeighbor(cell, Cell.Create(2, 7))).toBe(false);
        expect(Cell.IsNeighbor(cell, null)).toBe(false);
        expect(Cell.IsNeighbor(null, cell)).toBe(false);
    });

    it('Cell.CanHoldTile разводит поведение по типу клетки (switch)', () => {
        expect(Cell.CanHoldTile(Cell.Create(0, 0))).toBe(true);
        expect(Cell.CanHoldTile(Cell.Create(0, 0, CeilType.Normal))).toBe(true);
        expect(Cell.CanHoldTile(Cell.Create(0, 0, CeilType.Blocked))).toBe(false);
        expect(Cell.CanHoldTile({ Row: 0, Col: 0, Type: 99 as CeilType, Tile: null })).toBe(false);
    });

    it('Tile хранит идентификатор и тип без изменений', () => {
        const first = new Tile(1, TileType.Blue);
        const second = new Tile(2, TileType.Blue);

        expect(first.Id).toBe(1);
        expect(first.Type).toBe(TileType.Blue);
        expect(first.IsSuper).toBe(false);
        expect(first.IsMatchable).toBe(true);
        expect(second.Id).not.toBe(first.Id);

        const bomb = new Tile(3, TileType.Bomb);
        expect(bomb.IsSuper).toBe(true);
        expect(bomb.IsMatchable).toBe(false);
    });
});

describe('Dispatcher', () => {
    it('рассылает событие всем подписчикам и не дублирует подписку', () => {
        const dispatcher = new Dispatcher<(value: number) => void>();
        const handler = jest.fn();

        dispatcher.AddObserver(handler);
        dispatcher.AddObserver(handler);
        dispatcher.Post((item) => item(42));

        expect(handler).toHaveBeenCalledTimes(1);
        expect(handler).toHaveBeenCalledWith(42);
    });

    it('RemoveObserver и RemoveAll отключают подписчиков', () => {
        const dispatcher = new Dispatcher<(value: number) => void>();
        const handler = jest.fn();

        dispatcher.AddObserver(handler);
        dispatcher.RemoveObserver(handler);
        dispatcher.Post((item) => item(42));
        expect(handler).not.toHaveBeenCalled();

        dispatcher.AddObserver(handler);
        dispatcher.RemoveAll();
        dispatcher.Post((item) => item(42));
        expect(handler).not.toHaveBeenCalled();
    });

    it('подписчик, отписавшийся во время рассылки, получает текущее событие один раз', () => {
        const received: string[] = [];
        const dispatcher = new Dispatcher<{ OnEvent(): void }>();
        const second = { OnEvent: () => received.push('second') };
        const selfRemoving = {
            OnEvent: () => {
                received.push('self');
                dispatcher.RemoveObserver(selfRemoving);
            }
        };
        dispatcher.AddObserver(selfRemoving);
        dispatcher.AddObserver(second);

        dispatcher.Post((handler) => handler.OnEvent());
        dispatcher.Post((handler) => handler.OnEvent());

        expect(received).toEqual(['self', 'second', 'second']);
    });

    it('AbstractDispatcher даёт AddHandler/RemoveHandler наследникам', () => {
        const handler = { OnEvent: jest.fn() };
        const subject = new (class extends AbstractDispatcher<{ OnEvent(): void }> {
            public Fire(): void {
                this._dispatcher.Post((item) => item.OnEvent());
            }
        })();

        subject.AddHandler(handler);
        subject.Fire();
        subject.RemoveHandler(handler);
        subject.Fire();

        expect(handler.OnEvent).toHaveBeenCalledTimes(1);
    });

    it('AbstractDispatcher.RemoveAll отключает всех наследников', () => {
        const first = { OnEvent: jest.fn() };
        const second = { OnEvent: jest.fn() };
        const subject = new (class extends AbstractDispatcher<{ OnEvent(): void }> {
            public Fire(): void {
                this._dispatcher.Post((item) => item.OnEvent());
            }
        })();

        subject.AddHandler(first);
        subject.AddHandler(second);
        subject.RemoveAll();
        subject.Fire();

        expect(first.OnEvent).not.toHaveBeenCalled();
        expect(second.OnEvent).not.toHaveBeenCalled();
    });
});

describe('Random', () => {
    it('Next детерминирован при одинаковом сиде', () => {
        const first = createRandom(123);
        const second = createRandom(123);

        expect(new Array(5).fill(0).map(() => first.Next()))
            .toEqual(new Array(5).fill(0).map(() => second.Next()));
    });

    it('разные сиды дают разные последовательности', () => {
        expect(createRandom(1).Next()).not.toBe(createRandom(2).Next());
    });

    it('экземпляры независимы: сброс одного не влияет на другой', () => {
        const first = createRandom(1);
        const second = createRandom(1);
        expect(first.Next()).toBe(second.Next());

        first.Reset(2);
        expect(first.Next()).not.toBe(second.Next());
    });

    it('Next всегда в [0, 1), NextInt в [0, max)', () => {
        const random = createRandom(99);
        for (let i = 0; i < 200; i++) {
            const value = random.Next();
            expect(value).toBeGreaterThanOrEqual(0);
            expect(value).toBeLessThan(1);
        }
        for (let i = 0; i < 200; i++) {
            const value = random.NextInt(7);
            expect(Number.isInteger(value)).toBe(true);
            expect(value).toBeGreaterThanOrEqual(0);
            expect(value).toBeLessThan(7);
        }
    });

    it('NextInt(0) возвращает 0 и не ломает генератор', () => {
        const random = createRandom(5);
        expect(random.NextInt(0)).toBe(0);
        expect(random.Next()).toBeGreaterThanOrEqual(0);
    });

    it('Reset перезапускает последовательность с начала', () => {
        const random = createRandom(7);
        const first = random.Next();
        new Array(10).fill(0).forEach(() => random.Next());
        random.Reset(7);
        expect(random.Next()).toBe(first);
    });

    it('Reset нормализует отрицательный и дробный сид', () => {
        const random = createRandom(12.9);
        const expected = random.Next();

        random.Reset(12);
        expect(random.Next()).toBe(expected);

        random.Reset(-12);
        expect(random.Next()).toBe(expected);
    });

    it('Reset с NaN/Infinity не ломает генератор и начинает с состояния 1', () => {
        const random = createRandom(NaN);
        const fromNaN = random.Next();

        random.Reset(Infinity);
        const fromInfinity = random.Next();

        expect(fromNaN).toBe(fromInfinity);
        expect(fromNaN).toBeGreaterThanOrEqual(0);
        expect(fromNaN).toBeLessThan(1);
    });

    it('NextInt с неположительным аргументом не двигает последовательность', () => {
        const random = createRandom(5);
        const expected = random.Next();

        random.Reset(5);
        expect(random.NextInt(-9)).toBe(0);
        expect(random.Next()).toBe(expected);
    });
});
