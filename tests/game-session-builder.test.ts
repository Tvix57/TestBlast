import { GameMode } from '../assets/scripts/core/GameMode';
import { GameResult } from '../assets/scripts/core/GameResult';
import {
    BlastInstructionsFactory, Match3InstructionsFactory,
    MovesGoalInstruction, ScoreGoalInstruction, TimeGoalInstruction
} from '../assets/scripts/core/gameinstructions/GameInstructions';
import { GameSession } from '../assets/scripts/core/GameSession';
import { GameSessionBuilder, IGameSessionBuilder } from '../assets/scripts/core/GameSessionBuilder';
import { EndlessMatchParts } from '../assets/scripts/core/MatchParts';
import { createBuilder, createClock } from './helpers';

describe('GameSessionBuilder: трёхфазная сборка сессии', () => {
    const setup = createBuilder(777).Resolve(1, 0);

    it('Create получает доску и собирает основу без правил победы и поражения', () => {
        const session = GameSessionBuilder.Create(GameMode.Blast, setup).build();

        expect(session.Board).not.toBeNull();
        expect(session.Board.Rows).toBe(setup.Config.board.rows);
        expect(session.Goals).toHaveLength(0);
        expect(session.GetInstructionsFactory()).toBeInstanceOf(BlastInstructionsFactory);

        session.Start();
        expect(session.CheckEndGame()).toBe(GameResult.None);
    });

    it('addTargetScore/addMoveLimit/addTimeLimit дополняют сессию, build отдаёт резолвер', () => {
        const session = GameSessionBuilder.Create(GameMode.Blast, setup)
            .addTargetScore(900)
            .addMoveLimit(7)
            .addTimeLimit(60)
            .build();

        expect(session.Goals[0]).toBeInstanceOf(ScoreGoalInstruction);
        expect(session.TargetScore).toBe(900);
        expect(session.Resolver).not.toBeNull();

        session.Start();
        expect(session.Moves.Limit).toBe(7);
        expect(session.Timer.Limit).toBe(60);

        session.Score.Add(900);
        expect(session.CheckEndGame()).toBe(GameResult.Win);
    });

    it('addMoveLimit добавляет поражение, когда ходы исчерпаны', () => {
        const session = GameSessionBuilder.Create(GameMode.Blast, setup)
            .addMoveLimit(1)
            .build();

        session.Start();
        session.Moves.Spend();

        expect(session.CheckEndGame()).toBe(GameResult.Lose);
    });

    it('addTimeLimit добавляет поражение, когда время истекло', () => {
        const clock = createClock();
        const session = GameSessionBuilder.Create(GameMode.Blast, setup, clock.source)
            .addTimeLimit(1)
            .build();

        session.Start();
        clock.advance(1);

        expect(session.CheckEndGame()).toBe(GameResult.Lose);
    });

    it('без лимитов матч бесконечен: нет целей и условий поражения', () => {
        const session = GameSessionBuilder.Create(GameMode.Blast, setup).build();

        expect(session.Goals).toHaveLength(0);

        session.Start();
        expect(session.CheckEndGame()).toBe(GameResult.None);
    });

    it('нулевые targetScore/movesLimit/timeLimitSeconds не добавляют условия (бесконечный режим)', () => {
        const session = GameSessionBuilder.Create(GameMode.Blast, setup)
            .addTargetScore(0)
            .addMoveLimit(0)
            .addTimeLimit(0)
            .build();

        expect(session.Goals).toHaveLength(0);
        expect(session.TargetScore).toBe(0);

        session.Start();
        expect(session.CheckEndGame()).toBe(GameResult.None);
    });

    it('addTargetMove добавляет цель «продержаться N ходов»', () => {
        const session = GameSessionBuilder.Create(GameMode.Blast, setup)
            .addTargetMove(5)
            .build();

        expect(session.Goals[0]).toBeInstanceOf(MovesGoalInstruction);
    });

    it('addTargetTime добавляет цель «продержаться N секунд» и заводит таймер', () => {
        const clock = createClock();
        const session = GameSessionBuilder.Create(GameMode.Blast, setup, clock.source)
            .addTargetTime(30)
            .build();

        expect(session.Goals[0]).toBeInstanceOf(TimeGoalInstruction);
        expect(session.Timer.Limit).toBe(30);
    });

    it('build можно вызвать только один раз', () => {
        const builder = GameSessionBuilder.Create(GameMode.Blast, setup);

        builder.build();

        expect(() => builder.build()).toThrow(/build уже вызван/);
    });

    it('Create на неизвестном режиме бросает ошибку вместо тихого отката в Blast', () => {
        expect(() => GameSessionBuilder.Create(99 as GameMode, setup)).toThrow(/Неизвестный режим игры/);
    });

    it('фабрика следующего матча приходит параметром: NextLevel идёт в неё', () => {
        const calls: number[][] = [];
        const nextFactory: IGameSessionBuilder = {
            CreateLike: (session: GameSession, level: number, fieldVariant: number) => {
                calls.push([level, fieldVariant]);
                return session;
            }
        };
        const session = GameSessionBuilder.Create(GameMode.Blast, setup, createClock().source, nextFactory).build();

        const next = session.NextLevel();

        expect(calls).toEqual([[2, 0]]);
        expect(next).toBe(session);
    });

    it('части матча приходят параметром и наследуются следующим матчем', () => {
        const parts = new EndlessMatchParts();
        const session = GameSessionBuilder.Create(GameMode.Blast, setup, createClock().source, null, parts).build();

        const nextSetup = createBuilder(777).Resolve(2, 0);
        const next = GameSessionBuilder.CreateLike(session, nextSetup).build();

        expect(session.MatchParts).toBe(parts);
        expect(next.MatchParts).toBe(parts);
    });

    it('CreateLike сохраняет режим и пересобирает цель нового уровня', () => {
        const first = GameSessionBuilder.Create(GameMode.Match3, setup)
            .addTargetScore(500)
            .build();

        const nextSetup = createBuilder(777).Resolve(2, 0);
        const second = GameSessionBuilder.CreateLike(first, nextSetup)
            .addTargetScore(800)
            .build();

        expect(second.Level).toBe(2);
        expect(second.TargetScore).toBe(800);
        expect(second.GetInstructionsFactory()).toBeInstanceOf(Match3InstructionsFactory);
    });
});
