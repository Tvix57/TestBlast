import { TileInteractionType } from '../InstructionTypes';
import { BoosterFeature } from '../turn/features/BoosterFeature';
import { ShuffleFeature } from '../turn/features/ShuffleFeature';
import { TurnContext } from '../turn/TurnContext';
import { TurnPipeline } from '../turn/TurnPipeline';
import { ITurnResolverParts, TurnResolver } from '../turn/TurnResolver';
import { ITurnStep } from '../turn/TurnResult';
import { BlastClickFeature } from './BlastClickFeature';
import { BlastFieldRules } from './BlastFieldRules';
import { GroupSwapRule } from './GroupSwapRule';

/**
 * Стратегия хода blast: «голова» режима и общий конвейер фич.
 *
 * Правил хода здесь нет: очки, цепочки супер-тайлов, снятие клеток и дозаполнение
 * живут в фичах, поэтому match-3 переиспользует тот же конвейер.
 */
export class BlastTurnResolver extends TurnResolver {
    private _context: TurnContext;
    private _click: BlastClickFeature;
    private _booster: BoosterFeature;
    private _shuffle: ShuffleFeature = new ShuffleFeature(BlastFieldRules);

    constructor(parts: ITurnResolverParts) {
        super(parts.Interactions);
        this._context = new TurnContext(parts);
        const pipeline = TurnPipeline.Default();
        this._click = new BlastClickFeature(this._context, pipeline);
        this._booster = new BoosterFeature(this._context, pipeline, new GroupSwapRule(this._context));
        this.Register(TileInteractionType.Click, (intent) => this._click.Click(intent.Cells[0]));
        this.Register(TileInteractionType.UseBooster, (intent) => this._booster.Use(intent.Booster, intent.Cells));
    }

    public TryShuffle(steps: ITurnStep[]): boolean {
        return this._shuffle.TryShuffle(this._context, steps);
    }

    /** Гарантировать доступный ход на старте матча (без шагов для вида). */
    public EnsureStart(): void {
        this._shuffle.EnsureStart(this._context);
    }

    public HasAvailableMove(): boolean {
        return this._shuffle.HasAvailableMove(this._context);
    }
}
