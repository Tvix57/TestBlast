import { GameSession } from '../core/GameSession';

// См. docs/architecture/game/hud.md#IHudView
export interface IHudView {
    Bind(session: GameSession): void;
    SetTarget(target: number): void;
    SetScore(score: number): void;
    ShowScoreGain(points: number): void;
    SetMoves(left: number, showLimit: boolean): void;
    SetTime(remainingSeconds: number, limitSeconds: number, showTimer: boolean): void;
    RefreshTime(): void;
}
