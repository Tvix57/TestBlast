import { Cell } from '../assets/scripts/core/Cell';
import { GameMode } from '../assets/scripts/core/GameMode';
import { GameSessionFactory } from '../assets/scripts/core/GameSessionFactory';
import { buildSession, createBuilder, loadBoosterConfig } from './helpers';

function createFactory(): GameSessionFactory {
    return new GameSessionFactory(createBuilder(777), loadBoosterConfig());
}

describe('GameSession: инструкции как Processor', () => {
    it('blast не принимает обмен, match-3 не принимает клик', () => {
        const factory = createFactory();
        const first = Cell.Create(0, 0);
        const second = Cell.Create(0, 1);

        const blast = factory.Create(GameMode.Blast, 1, 0);
        blast.Start();
        expect(blast.SwapCells(first, second).Accepted).toBe(false);

        const match3 = factory.Create(GameMode.Match3, 1, 0);
        match3.Start();
        expect(match3.ClickCell(0, 0).Accepted).toBe(false);
        /** Свайп match-3 обрабатывает механика режима: далёкую пару она отклоняет. */
        expect(match3.SwapCells(first, Cell.Create(2, 2)).Accepted).toBe(false);
    });

    it('без фабрики переход на новый уровень запрещён', () => {
        const setup = createBuilder(777).Resolve(1, 0);
        const session = buildSession(setup);

        expect(() => session.NextLevel()).toThrow(/не задана фабрика/);
    });
});
