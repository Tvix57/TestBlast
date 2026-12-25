import { TileInteractionType } from '../InstructionTypes';
import { BoosterFeature } from '../turn/features/BoosterFeature';
import { ShuffleFeature } from '../turn/features/ShuffleFeature';
import { TurnContext } from '../turn/TurnContext';
import { TurnPipeline } from '../turn/TurnPipeline';
import { ITurnResolverParts, TurnResolver } from '../turn/TurnResolver';
import { ITurnStep } from '../turn/TurnResult';
import { Match3Cascade } from './Match3Cascade';
import { Match3FieldRules } from './Match3FieldRules';
import { Match3StartBoard } from './Match3StartBoard';
import { Match3SwapFeature } from './Match3SwapFeature';

// См. docs/features/match3.md#match3-turn-resolver
export class Match3TurnResolver extends TurnResolver {
    private _context: TurnContext;
    private _swap: Match3SwapFeature;
    private _booster: BoosterFeature;
    private _cascade: Match3Cascade;
    private _start: Match3StartBoard;
    private _shuffle: ShuffleFeature = new ShuffleFeature(Match3FieldRules);

    constructor(parts: ITurnResolverParts) {
        super(parts.Interactions);
        this._context = new TurnContext(parts);
        const pipeline = TurnPipeline.Default();
        this._cascade = new Match3Cascade(this._context, pipeline);
        this._start = new Match3StartBoard(this._context);
        this._swap = new Match3SwapFeature(this._context, this._cascade);
        this._booster = new BoosterFeature(this._context, pipeline, this._cascade);
        this.Register(TileInteractionType.Swap, (intent) => this._swap.Swap(intent.Cells[0], intent.Cells[1]));
        this.Register(TileInteractionType.UseBooster, (intent) => this._booster.Use(intent.Booster, intent.Cells));
    }

    public TryShuffle(steps: ITurnStep[]): boolean {
        const moved = this._shuffle.TryShuffle(this._context, steps);
        if (moved) {
            this._cascade.Continue(steps);
        }
        return moved;
    }

    public EnsureStart(): void {
        this._start.Ensure();
    }

    public HasAvailableMove(): boolean {
        return this._shuffle.HasAvailableMove(this._context);
    }
}
