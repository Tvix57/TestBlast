import { ActionEpoch } from '../assets/scripts/core/state/ActionEpoch';
import { TransitionTable } from '../assets/scripts/core/state/TransitionTable';

enum Phase {
    Idle,
    Busy,
    Done
}

describe('TransitionTable: правила переходов живут данными', () => {
    function createTable(): TransitionTable<Phase> {
        return new TransitionTable<Phase>(Phase.Idle, new Map<Phase, Phase[]>([
            [Phase.Idle, [Phase.Busy]],
            [Phase.Busy, [Phase.Idle, Phase.Done]],
            [Phase.Done, []]
        ]));
    }

    it('разрешённый переход меняет состояние, запрещённый — нет', () => {
        const table = createTable();

        expect(table.Current).toBe(Phase.Idle);
        expect(table.TryMove(Phase.Busy)).toBe(true);
        expect(table.Current).toBe(Phase.Busy);
        expect(table.TryMove(Phase.Busy)).toBe(false);
        expect(table.Current).toBe(Phase.Busy);
        expect(table.TryMove(Phase.Done)).toBe(true);
        expect(table.TryMove(Phase.Idle)).toBe(false);
    });

    it('Reset задаёт состояние без проверки и не выдаёт метку перехода', () => {
        const table = createTable();
        table.TryMove(Phase.Busy);
        table.TryMove(Phase.Done);

        table.Reset(Phase.Idle);

        expect(table.Current).toBe(Phase.Idle);
        expect(table.TryMove(Phase.Busy)).toBe(true);
    });
});

describe('ActionEpoch: одна шкала меток на доску', () => {
    it('NextEpoch делает прежние метки неактуальными', () => {
        const epoch = new ActionEpoch();
        const first = epoch.NextEpoch();

        expect(epoch.IsCurrent(first)).toBe(true);

        const second = epoch.NextEpoch();

        expect(second).toBeGreaterThan(first);
        expect(epoch.Current).toBe(second);
        expect(epoch.IsCurrent(first)).toBe(false);
        expect(epoch.IsCurrent(second)).toBe(true);
    });
});
