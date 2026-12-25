import { MatchTimer } from '../assets/scripts/core/MatchTimer';
import { ITickerHandler, MatchTicker } from '../assets/scripts/game/controllers/MatchTicker';
import { ISessionHolder } from '../assets/scripts/game/ISessionHolder';
import { createClock, createScheduler, modelClock } from './helpers';

/** Порт тика: сцена получает момент такта и финал одним объектом. */
function createHandler(): ITickerHandler & { OnTick: jest.Mock; OnExpired: jest.Mock } {
    return {
        OnTick: jest.fn(),
        OnExpired: jest.fn()
    };
}

/** Держатель сессии: тикеру нужен только таймер, остальное — забота сцены. */
function createHolder(timer: MatchTimer): ISessionHolder {
    return { Session: { Timer: timer } } as unknown as ISessionHolder;
}

describe('MatchTicker: ежесекундный тик таймера матча', () => {
    it('Start ставит такт из параметра и сразу отдаёт его в HUD', () => {
        const clock = createClock();
        const timer = new MatchTimer(180, clock.source);
        timer.Start();
        const scheduler = createScheduler();
        const handler = createHandler();
        const ticker = new MatchTicker(scheduler, createHolder(timer), handler);

        ticker.Start(1);

        expect(scheduler.Scheduled).not.toBeNull();
        expect(scheduler.Interval).toBe(1);
        expect(handler.OnTick).toHaveBeenCalledTimes(1);
        expect(handler.OnExpired).not.toHaveBeenCalled();
    });

    it('такт берётся из параметра, а не из литерала', () => {
        const timer = new MatchTimer(60, modelClock());
        timer.Start();
        const scheduler = createScheduler();
        const ticker = new MatchTicker(scheduler, createHolder(timer), createHandler());

        ticker.Start(0.25);

        expect(scheduler.Interval).toBe(0.25);
    });

    it('каждый такт планировщика даёт отдельный вызов в HUD', () => {
        const clock = createClock();
        const timer = new MatchTimer(180, clock.source);
        timer.Start();
        const scheduler = createScheduler();
        const handler = createHandler();
        const ticker = new MatchTicker(scheduler, createHolder(timer), handler);
        ticker.Start(1);

        clock.advance(30);
        expect(scheduler.Scheduled).not.toBeNull();
        (scheduler.Scheduled as () => void)();

        expect(handler.OnTick).toHaveBeenCalledTimes(2);
    });

    it('по истечении сообщает о финале', () => {
        const clock = createClock();
        const timer = new MatchTimer(180, clock.source);
        timer.Start();
        const scheduler = createScheduler();
        const handler = createHandler();
        const ticker = new MatchTicker(scheduler, createHolder(timer), handler);
        ticker.Start(1);

        clock.advance(181);
        (scheduler.Scheduled as () => void)();

        expect(handler.OnTick).toHaveBeenCalledTimes(2);
        expect(handler.OnExpired).toHaveBeenCalledTimes(1);
        expect(ticker.CanTick).toBe(true);
    });

    it('без лимита времени тик не ставится, время и финал не трогаются', () => {
        const clock = createClock();
        const timer = new MatchTimer(0, clock.source);
        timer.Start();
        const scheduler = createScheduler();
        const handler = createHandler();
        const ticker = new MatchTicker(scheduler, createHolder(timer), handler);

        ticker.Start(1);
        ticker.Refresh();

        expect(scheduler.Scheduled).toBeNull();
        expect(ticker.CanTick).toBe(false);
        expect(handler.OnTick).not.toHaveBeenCalled();
        expect(handler.OnExpired).not.toHaveBeenCalled();
    });

    it('Stop снимает тот же колбэк, который был поставлен', () => {
        const clock = createClock();
        const timer = new MatchTimer(60, clock.source);
        timer.Start();
        const scheduler = createScheduler();
        const ticker = new MatchTicker(scheduler, createHolder(timer), createHandler());
        ticker.Start(1);
        const scheduled = scheduler.Scheduled;

        ticker.Stop();

        expect(scheduled).not.toBeNull();
        expect(scheduler.Unscheduled).toBe(scheduled);
    });

    it('после смены матча такт идёт по таймеру новой сессии', () => {
        const clock = createClock();
        const first = new MatchTimer(180, clock.source);
        first.Start();
        const session = { Timer: first };
        const scheduler = createScheduler();
        const handler = createHandler();
        const ticker = new MatchTicker(scheduler, { Session: session } as unknown as ISessionHolder, handler);
        ticker.Start(1);

        const nextClock = createClock();
        const second = new MatchTimer(10, nextClock.source);
        second.Start();
        session.Timer = second;
        ticker.Refresh();

        expect(handler.OnTick).toHaveBeenCalledTimes(2);
        expect(handler.OnExpired).not.toHaveBeenCalled();

        nextClock.advance(11);
        ticker.Refresh();

        expect(handler.OnExpired).toHaveBeenCalledTimes(1);
    });

    it('без сессии в держателе тик не ставится и время не отдаётся', () => {
        const scheduler = createScheduler();
        const handler = createHandler();
        const ticker = new MatchTicker(scheduler, { Session: null } as unknown as ISessionHolder, handler);

        ticker.Start(1);
        ticker.Refresh();

        expect(ticker.CanTick).toBe(false);
        expect(scheduler.Scheduled).toBeNull();
        expect(handler.OnTick).not.toHaveBeenCalled();
        expect(handler.OnExpired).not.toHaveBeenCalled();
    });

    it('повторный Start не создаёт второй таймер', () => {
        const timer = new MatchTimer(60, modelClock());
        timer.Start();
        const scheduler = createScheduler();
        const ticker = new MatchTicker(scheduler, createHolder(timer), createHandler());

        ticker.Start(1);
        ticker.Start(1);
        ticker.Start(1);

        expect(scheduler.ScheduleCount).toBe(1);
    });

    it('повторный Stop снимает таймер один раз', () => {
        const timer = new MatchTimer(60, modelClock());
        timer.Start();
        const scheduler = createScheduler();
        const ticker = new MatchTicker(scheduler, createHolder(timer), createHandler());
        ticker.Start(1);

        ticker.Stop();
        ticker.Stop();

        expect(scheduler.UnscheduleCount).toBe(1);
    });

    it('после Stop новый Start снова ставит таймер', () => {
        const timer = new MatchTimer(60, modelClock());
        timer.Start();
        const scheduler = createScheduler();
        const ticker = new MatchTicker(scheduler, createHolder(timer), createHandler());

        ticker.Start(1);
        ticker.Stop();
        ticker.Start(1);

        expect(scheduler.ScheduleCount).toBe(2);
        expect(scheduler.UnscheduleCount).toBe(1);
    });
});
