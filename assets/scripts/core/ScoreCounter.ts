import { AbstractDispatcher } from './Dispatcher';

// См. docs/architecture/core/counters.md#IScoreHandler
export interface IScoreHandler {
    OnScoreChanged(score: number, gain: number): void;
}

// См. docs/architecture/core/counters.md#score-counter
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
