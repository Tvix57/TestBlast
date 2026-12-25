import { GameSession } from '../core/GameSession';

// См. docs/architecture/game/composition.md#ISessionHolder
export interface ISessionHolder {
    readonly Session: GameSession;
}
