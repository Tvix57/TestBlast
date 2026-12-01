import { ITurnResolver, ITurnResolverParts } from '../turn/TurnResolver';
import { IGameSessionInstructions } from './GameInstructionInterfaces';

/** Пересобирает инструкции режима под актуальные настройки матча. */
export interface IInstructionsFactory {
    Create(): IGameSessionInstructions;
    /** Стратегия хода режима: её выбирает фабрика, а `GameSessionBuilder` только устанавливает. */
    CreateResolver(parts: ITurnResolverParts): ITurnResolver;
}
