import { AbstractDispatcher } from './Dispatcher';

export interface IScoreHandler {
    /** `gain` — прирост счёта этим событием: 0 у сброса и у повторной рассылки того же значения. */
    OnScoreChanged(score: number, gain: number): void;
}

export class ScoreCounter extends AbstractDispatcher<IScoreHandler> {
    private _score: number = 0;

    public Get(): number {
        return this._score;
    }

    public Add(value: number): void {
        if (value === 0) {
            return;
        }
        const previous = this._score;
        this._score += value;
        const gain = this._score - previous;
        this._dispatcher.Post((handler) => handler.OnScoreChanged(this._score, gain));
    }

    public Reset(): void {
        this._score = 0;
        this._dispatcher.Post((handler) => handler.OnScoreChanged(this._score, 0));
    }
}
