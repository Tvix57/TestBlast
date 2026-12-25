import { GameMode } from '../assets/scripts/core/GameMode';
import { GameResult } from '../assets/scripts/core/GameResult';
import { GameSessionFactory } from '../assets/scripts/core/GameSessionFactory';
import {
    BlastInstructionsFactory, Match3InstructionsFactory
} from '../assets/scripts/core/gameinstructions/GameInstructions';
import { ConfigMatchParts, EndlessMatchParts, MatchKind } from '../assets/scripts/core/MatchParts';
import { ITimeSource } from '../assets/scripts/core/TimeSource';
import { createBuilder, createClock, loadBoosterConfig } from './helpers';

const BASE_SEED = 777;

describe('GameSessionFactory: сессия формируется под выбранный режим', () => {
    function createFactory(time?: ITimeSource): GameSessionFactory {
        return new GameSessionFactory(createBuilder(BASE_SEED), loadBoosterConfig(), time);
    }

    it('создаёт сессию для выбранного режима, уровня и варианта поля', () => {
        const factory = createFactory();

        const session = factory.Create(GameMode.Match3, 2, 1);

        expect(session.Level).toBe(2);
        expect(session.FieldVariant).toBe(1);
        expect(session.Seed).toBe(createBuilder(BASE_SEED).Resolve(2, 1).Seed);
        expect(session.Rules.ConfigFile).toEqual(loadBoosterConfig());
        expect(session.GetInstructionsFactory()).toBeInstanceOf(Match3InstructionsFactory);
    });

    it('создаёт blast-сессию с нужным уровнем и вариантом поля', () => {
        const factory = createFactory();

        const session = factory.Create(GameMode.Blast, 3, 0);

        expect(session.Level).toBe(3);
        expect(session.FieldVariant).toBe(0);
        expect(session.GetInstructionsFactory()).toBeInstanceOf(BlastInstructionsFactory);
    });

    it('CreateLike сохраняет поведение текущей сессии', () => {
        const factory = createFactory();
        const first = factory.Create(GameMode.Match3, 1, 0);

        const next = factory.CreateLike(first, 2, 0);

        expect(next).not.toBe(first);
        expect(next.Level).toBe(2);
        expect(next.GetInstructionsFactory()).toBeInstanceOf(Match3InstructionsFactory);
    });

    it('Create принимает вид матча, а CreateLike его сохраняет', () => {
        const factory = createFactory();

        const endless = factory.Create(GameMode.Blast, 1, 0, MatchKind.Endless);
        const nextEndless = factory.CreateLike(endless, 2, 0);
        const byConfig = factory.Create(GameMode.Blast, 1, 0);

        expect(endless.IsEndless).toBe(true);
        expect(endless.MatchParts).toBeInstanceOf(EndlessMatchParts);
        expect(nextEndless.IsEndless).toBe(true);
        expect(nextEndless.MatchParts).toBeInstanceOf(EndlessMatchParts);
        expect(byConfig.IsEndless).toBe(false);
        expect(byConfig.MatchParts).toBeInstanceOf(ConfigMatchParts);
    });

    it('таймер матча идёт по часам фабрики: время истекло — поражение', () => {
        const clock = createClock();
        const factory = createFactory(clock.source);
        const session = factory.Create(GameMode.Blast, 1, 0);

        session.Start();
        clock.advance(session.Timer.Limit);

        expect(session.Timer.IsExpired).toBe(true);
        expect(session.CheckEndGame()).toBe(GameResult.Lose);
    });

    it('источник времени переживает CreateLike: следующая сессия на тех же часах', () => {
        const clock = createClock();
        const factory = createFactory(clock.source);
        const first = factory.Create(GameMode.Blast, 1, 0);
        first.Start();

        const next = factory.CreateLike(first, 2, 0);
        next.Start();
        expect(next.Timer.Limit).toBeGreaterThan(0);
        clock.advance(next.Timer.Limit);

        expect(next.Timer.IsExpired).toBe(true);
        expect(next.CheckEndGame()).toBe(GameResult.Lose);
    });

    it('NextLevel пересобирает сессию на часах фабрики, а не на системных', () => {
        const clock = createClock();
        const factory = createFactory(clock.source);
        const first = factory.Create(GameMode.Blast, 1, 0);

        const next = first.NextLevel();
        next.Start();
        clock.advance(next.Timer.Limit);

        expect(next.Timer.IsExpired).toBe(true);
    });
});
