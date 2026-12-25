import { MatchTimer } from '../../core/MatchTimer';
import { ISessionHolder } from '../ISessionHolder';

// См. docs/architecture/game/composition.md#IMatchScheduler
export interface IMatchScheduler {
    Schedule(callback: () => void, intervalSeconds: number): void;
    Unschedule(callback: () => void): void;
}

// См. docs/architecture/game/composition.md#ITickerHandler
export interface ITickerHandler {
    OnTick(): void;
    OnExpired(): void;
}

// См. docs/architecture/game/composition.md#match-ticker
export class MatchTicker {
    private _scheduler: IMatchScheduler;
    private _holder: ISessionHolder;
    private _handler: ITickerHandler;
    private _tick: () => void;
    private _scheduled: boolean = false;

    constructor(scheduler: IMatchScheduler, holder: ISessionHolder, handler: ITickerHandler) {
        this._scheduler = scheduler;
        this._holder = holder;
        this._handler = handler;
        this._tick = () => this.Refresh();
    }

    public get CanTick(): boolean {
        const timer = this.readTimer();
        return !!timer && timer.IsEnabled;
    }

    public Start(intervalSeconds: number): void {
        if (!this.CanTick || this._scheduled) {
            return;
        }
        this._scheduled = true;
        this._scheduler.Schedule(this._tick, intervalSeconds);
        this.Refresh();
    }

    public Stop(): void {
        if (!this._scheduled) {
            return;
        }
        this._scheduled = false;
        this._scheduler.Unschedule(this._tick);
    }

    public Refresh(): void {
        const timer = this.readTimer();
        if (!timer || !timer.IsEnabled) {
            return;
        }
        this._handler.OnTick();
        if (timer.IsExpired) {
            this._handler.OnExpired();
        }
    }

    private readTimer(): MatchTimer {
        const session = this._holder.Session;
        return session ? session.Timer : null;
    }
}
