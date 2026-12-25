import { GameContext } from '../assets/scripts/core/GameContext';
import { GameMode } from '../assets/scripts/core/GameMode';
import { GameResult } from '../assets/scripts/core/GameResult';
import { Match3InstructionsFactory } from '../assets/scripts/core/gameinstructions/GameInstructions';
import {
    colorsOf, createClock, createTestContext, fieldLayouts, loadBoosterConfig, loadFieldConfigs, loadGameConfig
} from './helpers';

const BASE_SEED = 4242;

describe('GameContext: сессия создаётся после выбора режима', () => {
    beforeAll(() => {
        jest.spyOn(console, 'log').mockImplementation(() => undefined);
    });

    afterAll(() => {
        jest.restoreAllMocks();
    });

    it('до выбора режима сессии нет', () => {
        const context = createTestContext();

        expect(context.Session).toBeNull();
        expect(context.HasSession).toBe(false);
        expect(context.LevelBuilder.BaseSeed).toBe(BASE_SEED);
        expect(context.FieldCount).toBe(loadFieldConfigs().length);
        expect((context as any)._mode).toBeUndefined();
        expect((context as any).NextLevel).toBeUndefined();
        expect((context as any).RestartLevel).toBeUndefined();
        expect((context as any).LoadField).toBeUndefined();
    });

    it('CreateSession создаёт матч выбранного режима', () => {
        const context = createTestContext();

        const session = context.CreateSession(GameMode.Blast);

        expect(session).toBe(context.Session);
        expect(context.HasSession).toBe(true);
        expect(session.Level).toBe(1);
        expect(session.FieldVariant).toBe(0);
        expect(session.Seed).toBe(context.LevelBuilder.Resolve(1, 0).Seed);
        expect(session.Config.random.baseSeed).toBe(BASE_SEED);
        expect(session.Rules.ConfigFile).toEqual(loadBoosterConfig());
    });

    it('CreateSession принимает любой режим', () => {
        const context = createTestContext();

        const session = context.CreateSession(GameMode.Match3);

        expect(session.Level).toBe(1);
        expect(session.GetInstructionsFactory()).toBeInstanceOf(Match3InstructionsFactory);
        expect(context.Session).toBe(session);
    });

    it('бустер-конфиг доходит до конструктора матча', () => {
        const context = createTestContext();
        context.CreateSession(GameMode.Blast);

        expect(context.Session.Rules.ConfigFile).toEqual(loadBoosterConfig());
        const next = context.Session.NextLevel();
        context.ReplaceSession(next);
        expect(next.Rules.ConfigFile).toEqual(loadBoosterConfig());
    });

    it('NextLevel повышает уровень и сбрасывает вариант поля', () => {
        const context = createTestContext();
        context.CreateSession(GameMode.Match3);
        const first = context.Session;

        const next = first.NextLevel();
        context.ReplaceSession(next);

        expect(next).not.toBe(first);
        expect(next.GetInstructionsFactory()).toBeInstanceOf(Match3InstructionsFactory);
        expect(next.Level).toBe(2);
        expect(next.FieldVariant).toBe(0);
        expect(next.Seed).not.toBe(first.Seed);
        expect(next.Config.match.targetScore)
            .toBe(first.Config.match.targetScore + loadGameConfig().levels.targetScorePerLevel);
    });


    it('RestartLevel оставляет уровень, увеличивает вариант поля и даёт другое поле', () => {
        const context = createTestContext();
        context.CreateSession(GameMode.Blast);
        const first = context.Session;

        const restarted = first.RestartLevel();
        context.ReplaceSession(restarted);

        expect(restarted).not.toBe(first);
        expect(restarted.Level).toBe(first.Level);
        expect(restarted.FieldVariant).toBe(first.FieldVariant + 1);
        expect(restarted.Seed).not.toBe(first.Seed);
        expect(restarted.Config.match.targetScore).toBe(first.Config.match.targetScore);
    });

    it('ProgressAfter: победа открывает новый уровень, иначе — новый вариант поля', () => {
        const context = createTestContext();
        context.CreateSession(GameMode.Blast);
        const session = context.Session;

        expect(session.ProgressAfter(GameResult.Win))
            .toEqual({ Level: session.Level + 1, FieldVariant: 0 });
        expect(session.ProgressAfter(GameResult.Lose))
            .toEqual({ Level: session.Level, FieldVariant: session.FieldVariant + 1 });
        expect(session.ProgressAfter(GameResult.None))
            .toEqual({ Level: session.Level, FieldVariant: session.FieldVariant + 1 });
    });

    it('поле матча зависит только от сида сессии', () => {
        const context = createTestContext();
        const first = context.CreateSession(GameMode.Blast);
        first.Start();
        const firstField = colorsOf(first);

        // Матч с другим сидом между ними не должен влиять на повтор.
        context.CreateSession(GameMode.Blast, 2, 0).Start();

        const again = context.CreateSession(GameMode.Blast);
        again.Start();

        expect(colorsOf(again)).toBe(firstField);
    });

    it('LoadField загружает любой вариант поля, не меняя уровень', () => {
        const context = createTestContext();
        context.CreateSession(GameMode.Blast);
        const first = context.Session;

        expect(context.FieldCount).toBeGreaterThanOrEqual(2);

        const second = first.LoadField(1);
        context.ReplaceSession(second);
        expect(second).not.toBe(first);
        expect(second.Level).toBe(first.Level);
        expect(second.FieldVariant).toBe(1);
        expect(second.Seed).not.toBe(first.Seed);
        expect(second.Config.board.cells).toEqual(loadFieldConfigs()[1].board);

        const cycled = second.LoadField(context.FieldCount);
        context.ReplaceSession(cycled);
        expect(cycled.Level).toBe(first.Level);
        expect(cycled.Config.board.cells).toBeNull();
    });

    it('ClearSession убирает матч до следующего выбора режима', () => {
        const context = createTestContext();
        context.CreateSession(GameMode.Blast);

        context.ClearSession();

        expect(context.Session).toBeNull();
        expect(context.HasSession).toBe(false);

        const next = context.CreateSession(GameMode.Match3);
        expect(next.Level).toBe(1);
    });

    it('без базового сида контекст выбирает случайный, но воспроизводимый внутри себя', () => {
        const now = jest.spyOn(Date, 'now').mockReturnValue(1000);
        const random = jest.spyOn(Math, 'random').mockReturnValueOnce(0.25);
        try {
            const config = loadGameConfig();
            const context = new GameContext(config, loadBoosterConfig(), fieldLayouts(config));
            context.CreateSession(GameMode.Blast);

            expect(context.LevelBuilder.BaseSeed).toBe(251);
            expect(context.Session.Seed).toBe(context.LevelBuilder.Resolve(1, 0).Seed);
        } finally {
            now.mockRestore();
            random.mockRestore();
        }
    });

    it('прогрессия воспроизводима: одинаковый базовый сид — одинаковые матчи', () => {
        const first = createTestContext();
        const second = createTestContext();
        first.CreateSession(GameMode.Blast);
        second.CreateSession(GameMode.Blast);

        first.ReplaceSession(first.Session.RestartLevel());
        second.ReplaceSession(second.Session.RestartLevel());
        first.ReplaceSession(first.Session.NextLevel());
        second.ReplaceSession(second.Session.NextLevel());

        expect({
            level: first.Session.Level,
            fieldVariant: first.Session.FieldVariant,
            seed: first.Session.Seed
        }).toEqual({
            level: second.Session.Level,
            fieldVariant: second.Session.FieldVariant,
            seed: second.Session.Seed
        });
    });

    it('источник времени контекста задаёт таймер сессии и переживает новый уровень', () => {
        const clock = createClock();
        const context = createTestContext(BASE_SEED, clock.source);

        const session = context.CreateSession(GameMode.Blast);
        session.Start();
        clock.advance(session.Timer.Limit);
        expect(session.Timer.IsExpired).toBe(true);

        const next = session.NextLevel();
        next.Start();
        clock.advance(next.Timer.Limit);

        expect(next.Timer.IsExpired).toBe(true);
    });
});
