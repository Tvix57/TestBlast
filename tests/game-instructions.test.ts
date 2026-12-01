import { BoosterType } from '../assets/scripts/core/BoosterRules';
import { Cell } from '../assets/scripts/core/Cell';
import { MovesCounter } from '../assets/scripts/core/MovesCounter';
import {
    AllGoalsCompletedWinCondition, GameInstructions, Match3InstructionsFactory, MovesExhaustedLoseCondition,
    MovesGoalInstruction, REJECTED_OUTCOME, ScoreGoalInstruction, TileInteractionType, TimeExpiredLoseCondition,
    TimeGoalInstruction
} from '../assets/scripts/core/gameinstructions/GameInstructions';
import { IGameSessionContext } from '../assets/scripts/core/gameinstructions/GameInstructionInterfaces';
import { ITurnResolver } from '../assets/scripts/core/turn/TurnResolver';

function createContext(overrides: any = {}): IGameSessionContext {
    return {
        Board: null,
        Config: null,
        Score: { Get: () => 0 },
        Moves: { IsEnabled: true, Left: 3 },
        Timer: { IsExpired: false },
        Boosters: null,
        Rules: null,
        TargetScore: 100,
        Goals: [],
        ...overrides
    } as any;
}

/** Match-3 стратегия без частей сессии: проверяются только решения инструкций. */
function createMatch3Resolver(): ITurnResolver {
    return new Match3InstructionsFactory().CreateResolver({
        Board: null, TurnRules: null, Rules: null, Score: null,
        Moves: null, Boosters: null, Hooks: null, Random: null
    });
}

describe('GameInstructions: набор инструкций сессии', () => {
    it('blast и match-3 получают разные словари взаимодействий и пустые правила победы', () => {
        const blast = GameInstructions.CreateBlast();
        const match3 = GameInstructions.CreateMatch3();

        expect(blast.Interactions).toEqual([TileInteractionType.Click, TileInteractionType.UseBooster]);
        expect(match3.Interactions).toEqual([TileInteractionType.Swap, TileInteractionType.UseBooster]);
        expect(blast.Interactions).not.toContain(TileInteractionType.Swap);
        expect(match3.Interactions).not.toContain(TileInteractionType.Click);
        expect(blast.Goals).toHaveLength(0);
        expect(blast.WinConditions).toHaveLength(0);
        expect(blast.LoseConditions).toHaveLength(0);
    });

    it('части матча дополняют инструкции правилами победы и поражения', () => {
        const rules = GameInstructions.CreateBlast();
        GameInstructions.SetScoreGoal(rules, 500);
        GameInstructions.AddMovesLoseCondition(rules);
        GameInstructions.AddTimeLoseCondition(rules);

        expect(rules.Goals[0]).toBeInstanceOf(ScoreGoalInstruction);
        expect((rules.Goals[0] as ScoreGoalInstruction).GetTarget(createContext())).toBe(500);
        expect(rules.WinConditions[0]).toBeInstanceOf(AllGoalsCompletedWinCondition);
        expect(rules.LoseConditions.some((item) => item instanceof MovesExhaustedLoseCondition)).toBe(true);
        expect(rules.LoseConditions.some((item) => item instanceof TimeExpiredLoseCondition)).toBe(true);

        // Повторные вызовы не дублируют правила.
        GameInstructions.SetScoreGoal(rules, 900);
        GameInstructions.AddMovesLoseCondition(rules);
        expect(rules.Goals).toHaveLength(1);
        expect((rules.Goals[0] as ScoreGoalInstruction).GetTarget(createContext())).toBe(900);
        expect(rules.LoseConditions.filter((item) => item instanceof MovesExhaustedLoseCondition)).toHaveLength(1);
    });

    it('Clone копирует массивы словаря и правил', () => {
        const source = GameInstructions.CreateBlast();
        const clone = GameInstructions.Clone(source);

        expect(clone).not.toBe(source);
        expect(clone.Interactions).not.toBe(source.Interactions);
        expect(clone.Interactions).toEqual(source.Interactions);
        expect(clone.Goals).not.toBe(source.Goals);
        expect(clone.WinConditions).not.toBe(source.WinConditions);
    });

    it('match-3: стратегия отклоняет все действия, пока механика не реализована', () => {
        const resolver = createMatch3Resolver();
        const first = Cell.Create(0, 0);
        const second = Cell.Create(0, 1);

        expect(resolver.Execute({ Type: TileInteractionType.Click, Cells: [first] }).Accepted).toBe(false);
        expect(resolver.Execute({ Type: TileInteractionType.Swap, Cells: [first, second] }).Accepted).toBe(false);
        expect(resolver.Execute({
            Type: TileInteractionType.UseBooster, Cells: [first], Booster: BoosterType.Bomb
        }).Accepted).toBe(false);
        expect(resolver.HasAvailableMove()).toBe(true);
        expect(resolver.TryShuffle([])).toBe(true);
        expect(() => resolver.EnsureStart()).not.toThrow();
    });

    it('намерение без клеток отклоняется базой стратегии', () => {
        const resolver = createMatch3Resolver();

        expect(resolver.Execute({ Type: TileInteractionType.Click, Cells: [] }).Accepted).toBe(false);
        expect(resolver.Execute({ Type: TileInteractionType.Swap, Cells: [Cell.Create(0, 0)] }).Accepted).toBe(false);
    });

    it('общий отказ заморожен: шаги нельзя дополнить', () => {
        expect(REJECTED_OUTCOME.Accepted).toBe(false);
        expect(REJECTED_OUTCOME.Steps).toHaveLength(0);
        expect(() => REJECTED_OUTCOME.Steps.push({ Type: 'swap' } as any)).toThrow();
        expect(REJECTED_OUTCOME.Steps).toHaveLength(0);
    });

    it('цель по очкам и условие победы читают счёт и цель', () => {
        let score = 40;
        const goal = new ScoreGoalInstruction();
        const win = new AllGoalsCompletedWinCondition();
        const context = createContext({
            Score: { Get: () => score },
            Goals: [goal]
        });

        expect(goal.GetProgress(context)).toBe(40);
        expect(goal.GetTarget(context)).toBe(100);
        expect(goal.IsCompleted(context)).toBe(false);
        expect(win.IsSatisfied(context)).toBe(false);
        expect(goal.Describe(context)).toContain('100');

        score = 100;
        expect(goal.IsCompleted(context)).toBe(true);
        expect(win.IsSatisfied(context)).toBe(true);
    });

    it('условия проигрыша проверяют ходы и таймер', () => {
        const moves = new MovesExhaustedLoseCondition();
        const timer = new TimeExpiredLoseCondition();

        const exhausted = new MovesCounter();
        exhausted.Configure(2);
        exhausted.Spend();
        exhausted.Spend();
        expect(moves.IsSatisfied(createContext({ Moves: exhausted }))).toBe(true);

        const endless = new MovesCounter();
        endless.Configure(0);
        expect(moves.IsSatisfied(createContext({ Moves: endless }))).toBe(false);
        expect(timer.IsSatisfied(createContext({ Timer: { IsExpired: true } }))).toBe(true);
        expect(timer.IsSatisfied(createContext({ Timer: { IsExpired: false } }))).toBe(false);
    });

    it('цели «продержаться N ходов/секунд» читают счётчик ходов и таймер', () => {
        const movesGoal = new MovesGoalInstruction(3);
        const timeGoal = new TimeGoalInstruction(10);
        const state = { made: 0, elapsed: 0 };
        const context = createContext({
            Moves: { IsEnabled: true, Left: 0, get Made() { return state.made; } },
            Timer: { IsExpired: false, get Elapsed() { return state.elapsed; } }
        });

        expect(movesGoal.GetProgress(context)).toBe(0);
        expect(movesGoal.IsCompleted(context)).toBe(false);
        state.made = 3;
        expect(movesGoal.IsCompleted(context)).toBe(true);
        expect(movesGoal.Describe(context)).toContain('3');

        expect(timeGoal.GetProgress(context)).toBe(0);
        expect(timeGoal.IsCompleted(context)).toBe(false);
        state.elapsed = 10;
        expect(timeGoal.IsCompleted(context)).toBe(true);
        expect(timeGoal.Describe(context)).toContain('10');
    });
});
