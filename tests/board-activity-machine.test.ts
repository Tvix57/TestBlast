import { BoardActivity, BoardActivityMachine } from '../assets/scripts/game/controllers/BoardActivityMachine';

describe('BoardActivityMachine: активность доски и метки отмены', () => {
    it('новая машина в простое и не блокирует ввод', () => {
        const machine = new BoardActivityMachine();

        expect(machine.Activity).toBe(BoardActivity.Idle);
        expect(machine.IsBusy).toBe(false);
    });

    it('Enter блокирует ввод и выдаёт метку, которая живёт до следующего процесса', () => {
        const machine = new BoardActivityMachine();

        const token = machine.Enter(BoardActivity.Building);

        expect(machine.Activity).toBe(BoardActivity.Building);
        expect(machine.IsBusy).toBe(true);
        expect(machine.IsCurrent(token)).toBe(true);

        const next = machine.Enter(BoardActivity.Playing);
        expect(next).toBeGreaterThan(token);
        expect(machine.IsCurrent(token)).toBe(false);
    });

    it('Renew обрывает прежние завершения, не меняя активность', () => {
        const machine = new BoardActivityMachine();
        const entered = machine.Enter(BoardActivity.Playing);

        const renewed = machine.Renew();

        expect(machine.Activity).toBe(BoardActivity.Playing);
        expect(machine.IsCurrent(renewed)).toBe(true);
        expect(machine.IsCurrent(entered)).toBe(false);
    });

    it('Reset возвращает простой и обесценивает недоигранные метки', () => {
        const machine = new BoardActivityMachine();
        const token = machine.Enter(BoardActivity.Invalid);

        machine.Reset();

        expect(machine.Activity).toBe(BoardActivity.Idle);
        expect(machine.IsBusy).toBe(false);
        expect(machine.IsCurrent(token)).toBe(false);
    });

    it('TryExit выходит только из указанного процесса', () => {
        const machine = new BoardActivityMachine();
        machine.Enter(BoardActivity.Building);

        expect(machine.TryExit(BoardActivity.Playing)).toBe(false);
        expect(machine.Activity).toBe(BoardActivity.Building);

        machine.Enter(BoardActivity.Playing);
        expect(machine.TryExit(BoardActivity.Playing)).toBe(true);
        expect(machine.Activity).toBe(BoardActivity.Idle);
    });
});
