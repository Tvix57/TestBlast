import { MatchFlow, MatchPhase } from '../assets/scripts/game/controllers/MatchFlow';

describe('MatchFlow: ход контроллера и отдача финала', () => {
    it('новый поток открыт для ввода', () => {
        const flow = new MatchFlow();

        expect(flow.Phase).toBe(MatchPhase.Idle);
        expect(flow.CanAcceptInput).toBe(true);
    });

    it('во время хода ввод закрыт, после анимации снова открыт', () => {
        const flow = new MatchFlow();

        expect(flow.TryBeginTurn()).toBe(true);
        expect(flow.CanAcceptInput).toBe(false);
        expect(flow.TryBeginTurn()).toBe(false);

        expect(flow.TryEndTurn()).toBe(true);
        expect(flow.CanAcceptInput).toBe(true);
    });

    it('финал отдаётся один раз и закрывает поток', () => {
        const flow = new MatchFlow();

        expect(flow.TryEnd()).toBe(true);
        expect(flow.TryEnd()).toBe(false);
        expect(flow.CanAcceptInput).toBe(false);
        expect(flow.TryBeginTurn()).toBe(false);
    });

    it('во время анимации финал ждёт окончания хода', () => {
        const flow = new MatchFlow();
        flow.TryBeginTurn();

        expect(flow.TryEnd()).toBe(false);

        flow.TryEndTurn();
        expect(flow.TryEnd()).toBe(true);
    });

    it('окончание хода без начала ничего не меняет', () => {
        const flow = new MatchFlow();

        expect(flow.TryEndTurn()).toBe(false);
        expect(flow.Phase).toBe(MatchPhase.Idle);
    });

    it('Reset открывает поток нового матча', () => {
        const flow = new MatchFlow();
        flow.TryEnd();

        flow.Reset();

        expect(flow.Phase).toBe(MatchPhase.Idle);
        expect(flow.CanAcceptInput).toBe(true);
        expect(flow.TryEnd()).toBe(true);
    });
});
