import { IInteraction, REJECTED_OUTCOME, TileInteractionType } from '../InstructionTypes';
import { ITurnSetupParts } from './TurnContext';
import { ITurnHooks } from './ITurnHooks';
import { ITurnOutcome, ITurnStep } from './TurnResult';

// См. docs/architecture/core/turn/resolver.md#ITurnResolverSetupParts
export interface ITurnResolverSetupParts extends ITurnSetupParts {
    readonly Interactions: TileInteractionType[];
}

// См. docs/architecture/core/turn/resolver.md#ITurnResolverParts
export interface ITurnResolverParts extends ITurnResolverSetupParts {
    readonly Hooks: ITurnHooks;
}

// См. docs/architecture/core/turn/resolver.md#ITurnIntentHandler
export interface ITurnIntentHandler {
    (intent: IInteraction): ITurnOutcome;
}

// См. docs/architecture/core/turn/resolver.md#ITurnResolver
export interface ITurnResolver {
    Execute(intent: IInteraction): ITurnOutcome;
    EnsureStart(): void;
    HasAvailableMove(): boolean;
    TryShuffle(steps: ITurnStep[]): boolean;
}

// См. docs/architecture/core/turn/resolver.md#ITurnResolverFactory
export interface ITurnResolverFactory {
    CreateResolver(hooks: ITurnHooks): ITurnResolver;
}

// См. docs/architecture/core/turn/resolver.md#turn-resolver
export abstract class TurnResolver implements ITurnResolver {
    private _allowed: TileInteractionType[];
    private _handlers: Map<TileInteractionType, ITurnIntentHandler> = new Map();

    public constructor(interactions: TileInteractionType[] = []) {
        this._allowed = (interactions || []).slice();
    }

    protected Register(type: TileInteractionType, handler: ITurnIntentHandler): void {
        if (this._allowed.indexOf(type) < 0) {
            return;
        }
        this._handlers.set(type, handler);
    }

    public Execute(intent: IInteraction): ITurnOutcome {
        if (!intent || !intent.Cells || intent.Cells.length === 0) {
            return REJECTED_OUTCOME;
        }
        const handler = this._handlers.get(intent.Type);
        return handler ? handler(intent) : REJECTED_OUTCOME;
    }

    public HasAvailableMove(): boolean {
        return true;
    }

    public TryShuffle(steps: ITurnStep[]): boolean {
        return false;
    }

    public EnsureStart(): void {
    }
}
