import { ITurnResolver, ITurnResolverParts } from '../turn/TurnResolver';
import { IGameSessionInstructions } from './GameInstructionInterfaces';

/** Пересобирает инструкции режима под актуальные настройки матча. */
export interface IInstructionsFactory {
    Create(): IGameSessionInstructions;
    /** Стратегия хода режима: её выбирает фабрика, `GameSessionBuilder` передаёт её сессии портом. */
    CreateResolver(parts: ITurnResolverParts): ITurnResolver;
}
