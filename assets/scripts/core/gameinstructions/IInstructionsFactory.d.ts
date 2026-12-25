import { ITurnResolver, ITurnResolverParts } from '../turn/TurnResolver';
import { IGameSessionInstructions } from './GameInstructionInterfaces';

// См. docs/architecture/core/instructions.md#IInstructionsFactory
export interface IInstructionsFactory {
    Create(): IGameSessionInstructions;
    CreateResolver(parts: ITurnResolverParts): ITurnResolver;
}
