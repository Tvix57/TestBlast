import { GameSession } from '../core/GameSession';

/**
 * Держатель сессии: сессия пересоздаётся на каждый матч, поэтому потребитель берёт ссылку
 * в момент использования, а не запоминает её в конструкторе.
 */
export interface ISessionHolder {
    readonly Session: GameSession;
}
