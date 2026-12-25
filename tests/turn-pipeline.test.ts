import { Cell } from '../assets/scripts/core/Cell';
import { GameSession } from '../assets/scripts/core/GameSession';
import { Random } from '../assets/scripts/core/Random';
import { TileType } from '../assets/scripts/core/Tile';
import { BlastFieldRules } from '../assets/scripts/core/blast/BlastFieldRules';
import { TurnContext } from '../assets/scripts/core/turn/TurnContext';
import { ITurnDraft, ITurnFeature } from '../assets/scripts/core/turn/TurnFeature';
import { MovesFeature } from '../assets/scripts/core/turn/features/MovesFeature';
import { TurnPipeline } from '../assets/scripts/core/turn/TurnPipeline';
import { ITurnStep } from '../assets/scripts/core/turn/TurnResult';
import { TurnStepType } from '../assets/scripts/core/turn/TurnStepType';
import { createGame, checkerboard, startWithBoard } from './helpers';

/** Фича-шпион: записывает свой вызов и добавляет шаг, чтобы проверять порядок и кратность. */
class SpyFeature implements ITurnFeature {
    constructor(private _log: string[], private _name: string) {}

    public Apply(_context: TurnContext, draft: ITurnDraft): void {
        this._log.push(this._name);
        draft.Steps.push({ Type: TurnStepType.Shuffle, Placements: [] } as any);
    }
}

/** Контекст хода на живой сессии: конвейеру нужны реальные доска, счёт и правила. */
function contextOf(game: GameSession): TurnContext {
    return new TurnContext({
        Board: game.Board,
        TurnRules: {
            Score: game.Config.score,
            MinGroupSize: game.Config.board.minGroupSize,
            ShuffleAttempts: game.Config.shuffle.maxAttempts
        },
        Rules: game.Rules,
        Score: game.Score,
        Moves: game.Moves,
        Boosters: game.Boosters,
        Hooks: game,
        Random: new Random()
    });
}

/** Замысел хода без клеток: фичи-шпионы модель не читают. */
function emptyDraft(steps: ITurnStep[] = [], costsMove: boolean = true): ITurnDraft {
    return {
        Primary: [],
        GroupSize: 0,
        PerTile: 0,
        SpawnCell: Cell.Create(0, 0),
        CostsMove: costsMove,
        Steps: steps
    };
}

describe('TurnPipeline: композиция фич хода', () => {
    it('фича вызывается ровно один раз и в порядке сборки', () => {
        const log: string[] = [];
        const pipeline = new TurnPipeline([new SpyFeature(log, 'blast'), new SpyFeature(log, 'refill')]);

        pipeline.Run(null, emptyDraft());

        expect(log).toEqual(['blast', 'refill']);
    });

    it('шаги всех фич собираются в один список в порядке применения', () => {
        const pipeline = new TurnPipeline([new SpyFeature([], 'first'), new SpyFeature([], 'second')]);
        const draft = emptyDraft();

        const steps = pipeline.Run(null, draft);

        expect(steps).toBe(draft.Steps);
        expect(steps).toHaveLength(2);
    });

    it('шаги, начатые головой хода, остаются впереди шагов фич', () => {
        const pipeline = new TurnPipeline([new SpyFeature([], 'refill')]);
        const swap = {
            Type: TurnStepType.Swap, First: Cell.Create(0, 0), Second: Cell.Create(0, 1)
        } as ITurnStep;

        const steps = pipeline.Run(null, emptyDraft([swap]));

        expect(steps.map((step) => step.Type)).toEqual([TurnStepType.Swap, TurnStepType.Shuffle]);
    });

    it('пустой конвейер ничего не добавляет', () => {
        expect(new TurnPipeline([]).Run(null, emptyDraft())).toEqual([]);
    });

    it('конвейер по умолчанию: взрыв, падение и дозаполнение', () => {
        const game = createGame({ seed: 21 });
        game.Start();
        const size = game.Config.board.minGroupSize;
        for (let col = 0; col < size; col++) {
            game.Board.SetTile(0, col, game.Board.CreateTile(TileType.Red));
        }
        const primary = BlastFieldRules.FindGroup(game.Board, 0, 0);
        const draft: ITurnDraft = {
            Primary: primary,
            GroupSize: primary.length,
            PerTile: game.Config.score.perTile,
            SpawnCell: Cell.Create(0, 0),
            CostsMove: true,
            Steps: []
        };

        const steps = TurnPipeline.Default().Run(contextOf(game), draft);

        expect(steps.map((step) => step.Type))
            .toEqual([TurnStepType.Blast, TurnStepType.DropTiles, TurnStepType.Refill]);
    });

    it('фича списания уменьшает остаток ходов ровно на один', () => {
        const game = createGame({ seed: 22, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, checkerboard());
        const before = game.Moves.Left;

        const steps = new TurnPipeline([new MovesFeature()]).Run(contextOf(game), emptyDraft());

        expect(steps).toEqual([]);
        expect(game.Moves.Left).toBe(before - 1);
    });

    it('ход не списывается, если голова режима пометила его бесплатным', () => {
        const game = createGame({ seed: 23, movesLimit: 5, targetScore: 100000 });
        startWithBoard(game, checkerboard());
        const before = game.Moves.Left;

        new TurnPipeline([new MovesFeature()]).Run(contextOf(game), emptyDraft([], false));

        expect(game.Moves.Left).toBe(before);
    });
});
