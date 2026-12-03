import { BoosterType } from '../assets/scripts/core/BoosterRules';
import { Cell } from '../assets/scripts/core/Cell';
import { GameMode } from '../assets/scripts/core/GameMode';
import { GameSessionBuilder } from '../assets/scripts/core/GameSessionBuilder';
import { TileInteractionType } from '../assets/scripts/core/InstructionTypes';
import { Match3FieldRules } from '../assets/scripts/core/match3/Match3FieldRules';
import { ITurnResolver, TurnResolver } from '../assets/scripts/core/turn/TurnResolver';
import { TurnOutcome } from '../assets/scripts/core/turn/TurnOutcome';
import { BlastTurnResolver } from '../assets/scripts/core/blast/BlastTurnResolver';
import { Match3TurnResolver } from '../assets/scripts/core/match3/Match3TurnResolver';
import { createBuilder } from './helpers';

/** Стратегия без переопределений: проверяются решения базы `TurnResolver`. */
class PlainTurnResolver extends TurnResolver {}

/** Стратегия с одним зарегистрированным обработчиком: проверяется реестр базы. */
class ClickOnlyResolver extends TurnResolver {
    public Calls: number = 0;

    constructor(interactions: TileInteractionType[]) {
        super(interactions);
        this.Register(TileInteractionType.Click, () => {
            this.Calls++;
            return TurnOutcome.Accepted([]);
        });
    }
}

describe('Стратегия хода: резолвер выбирается режимом', () => {
    const setup = createBuilder(777).Resolve(1, 0);

    it('blast получает BlastTurnResolver, match-3 — Match3TurnResolver', () => {
        const blast: ITurnResolver = GameSessionBuilder.Create(GameMode.Blast, setup).build().Resolver;
        const match3: ITurnResolver = GameSessionBuilder.Create(GameMode.Match3, setup).build().Resolver;

        expect(blast).toBeInstanceOf(BlastTurnResolver);
        expect(blast).toBeInstanceOf(TurnResolver);
        expect(match3).toBeInstanceOf(Match3TurnResolver);
        expect(match3).not.toBeInstanceOf(BlastTurnResolver);
    });

    it('CreateLike (новый уровень) сохраняет стратегию режима', () => {
        const blast = GameSessionBuilder.Create(GameMode.Blast, setup).build();
        const match3 = GameSessionBuilder.Create(GameMode.Match3, setup).build();

        const nextBlast = GameSessionBuilder.CreateLike(blast, setup).build();
        const nextMatch3 = GameSessionBuilder.CreateLike(match3, setup).build();

        expect(nextBlast.Resolver).toBeInstanceOf(BlastTurnResolver);
        expect(nextMatch3.Resolver).toBeInstanceOf(Match3TurnResolver);
    });

    it('match-3 отклоняет клик и бустер без цели, но ищет ход обменом', () => {
        const session = GameSessionBuilder.Create(GameMode.Match3, setup).build();
        session.Start();
        const first = Cell.Create(0, 0);

        expect(session.ClickCell(first.Row, first.Col).Accepted).toBe(false);
        /** Телепорт — парный бустер: одной клетки мало, отказ остаётся отказом. */
        expect(session.UseBooster(BoosterType.Teleport, [first]).Accepted).toBe(false);
        expect(session.Resolver.HasAvailableMove()).toBe(true);
        expect(Match3FieldRules.FindRuns(session.Board, session.Config.board.minGroupSize)).toHaveLength(0);
    });

    it('база стратегии отклоняет чужие действия и не трогает поле на старте', () => {
        const resolver: ITurnResolver = new PlainTurnResolver();
        const first = Cell.Create(0, 0);
        const second = Cell.Create(0, 1);

        expect(resolver.Execute({ Type: TileInteractionType.Click, Cells: [first] }).Accepted).toBe(false);
        expect(resolver.Execute({ Type: TileInteractionType.Swap, Cells: [first, second] }).Accepted).toBe(false);
        expect(resolver.Execute({
            Type: TileInteractionType.UseBooster, Cells: [first], Booster: BoosterType.Bomb
        }).Accepted).toBe(false);
        expect(resolver.HasAvailableMove()).toBe(true);
        expect(resolver.TryShuffle([])).toBe(false);
        expect(() => resolver.EnsureStart()).not.toThrow();
    });

    it('Interact до старта матча отклоняется', () => {
        const session = GameSessionBuilder.Create(GameMode.Blast, setup).build();

        const outcome = session.Interact({
            Type: TileInteractionType.Click, Cells: [Cell.Create(0, 0)]
        });

        expect(outcome.Accepted).toBe(false);
        expect(session.Moves.Made).toBe(0);
    });

    it('реестр обработчиков собирается из словаря режима: без Click клик отклоняется', () => {
        const allowed = new ClickOnlyResolver([TileInteractionType.Click]);
        const denied = new ClickOnlyResolver([TileInteractionType.UseBooster]);
        const click = { Type: TileInteractionType.Click, Cells: [Cell.Create(0, 0)] };

        expect(allowed.Execute(click).Accepted).toBe(true);
        expect(allowed.Calls).toBe(1);
        expect(denied.Execute(click).Accepted).toBe(false);
        expect(denied.Calls).toBe(0);
    });

    it('намерение без клеток отклоняется до обработчика', () => {
        const resolver = new ClickOnlyResolver([TileInteractionType.Click]);

        expect(resolver.Execute({ Type: TileInteractionType.Click, Cells: [] }).Accepted).toBe(false);
        expect(resolver.Execute(null).Accepted).toBe(false);
        expect(resolver.Calls).toBe(0);
    });

    it('blast не регистрирует Swap: прямой вызов стратегии отклоняется', () => {
        const resolver = GameSessionBuilder.Create(GameMode.Blast, setup).build().Resolver;

        const outcome = resolver.Execute({
            Type: TileInteractionType.Swap, Cells: [Cell.Create(0, 0), Cell.Create(0, 1)]
        });

        expect(outcome.Accepted).toBe(false);
        expect(outcome.Steps).toHaveLength(0);
    });
});
