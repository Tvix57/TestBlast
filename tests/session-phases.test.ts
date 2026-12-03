import { GameState } from '../assets/scripts/core/GameResult';
import { SessionPhase, SessionStateMachine } from '../assets/scripts/core/state/SessionStateMachine';

describe('SessionStateMachine: таблица переходов жизненного цикла', () => {
    it('новая машина ждёт старта и не принимает ввод', () => {
        const machine = new SessionStateMachine();

        expect(machine.Phase).toBe(SessionPhase.Waiting);
        expect(machine.State).toBe(GameState.Waiting);
        expect(machine.CanAcceptInput).toBe(false);
        expect(machine.IsFinished).toBe(false);
    });

    it('пауза не выходит наружу: State остаётся playing', () => {
        const machine = new SessionStateMachine();
        machine.TryStart();

        expect(machine.TryPause()).toBe(true);

        expect(machine.Phase).toBe(SessionPhase.Paused);
        expect(machine.State).toBe(GameState.Playing);
        expect(machine.CanAcceptInput).toBe(false);
    });

    it('из ожидания пауза, продолжение и финал недоступны', () => {
        const machine = new SessionStateMachine();

        expect(machine.TryPause()).toBe(false);
        expect(machine.TryResume()).toBe(false);
        expect(machine.TryFinish()).toBe(false);
        expect(machine.Phase).toBe(SessionPhase.Waiting);
    });

    it('Resume снимает только собственную паузу', () => {
        const machine = new SessionStateMachine();
        machine.TryStart();

        expect(machine.TryResume()).toBe(false);
        expect(machine.Phase).toBe(SessionPhase.Playing);

        machine.TryPause();
        expect(machine.TryResume()).toBe(true);
        expect(machine.CanAcceptInput).toBe(true);
    });

    it('финал терминален: пауза и продолжение после него не проходят', () => {
        const machine = new SessionStateMachine();
        machine.TryStart();
        machine.TryPause();

        expect(machine.TryFinish()).toBe(true);

        expect(machine.Phase).toBe(SessionPhase.Finished);
        expect(machine.State).toBe(GameState.Finished);
        expect(machine.IsFinished).toBe(true);
        expect(machine.TryFinish()).toBe(false);
        expect(machine.TryPause()).toBe(false);
        expect(machine.TryResume()).toBe(false);
    });

    it('TryStart запускает матч заново из паузы и из финала', () => {
        const machine = new SessionStateMachine();
        machine.TryStart();
        machine.TryPause();

        expect(machine.TryStart()).toBe(true);
        expect(machine.Phase).toBe(SessionPhase.Playing);
        expect(machine.CanAcceptInput).toBe(true);

        machine.TryFinish();
        expect(machine.TryStart()).toBe(true);
        expect(machine.Phase).toBe(SessionPhase.Playing);
        expect(machine.IsFinished).toBe(false);
    });
});
