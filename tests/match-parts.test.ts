import { GameMode } from '../assets/scripts/core/GameMode';
import { GameResult } from '../assets/scripts/core/GameResult';
import { ConfigMatchParts, EndlessMatchParts, MatchKind, MatchParts } from '../assets/scripts/core/MatchParts';
import {
    checkerboard, createEndlessGame, createGame, createTestContext, expectedPoints, loadGameConfig,
    startWithBoard, withCells
} from './helpers';

describe('MatchParts: вид матча решает, откуда берутся цели и лимиты', () => {
    it('каталог отдаёт части по виду матча, неизвестный вид — конфиг уровня', () => {
        expect(MatchParts.Resolve(MatchKind.Config)).toBeInstanceOf(ConfigMatchParts);
        expect(MatchParts.Resolve(MatchKind.Endless)).toBeInstanceOf(EndlessMatchParts);
        expect(MatchParts.Resolve(99 as MatchKind)).toBeInstanceOf(ConfigMatchParts);
    });

    it('части конфига переносят цели и лимиты уровня в сессию', () => {
        const session = createGame({ movesLimit: 5, timeLimitSeconds: 60, targetScore: 500 });
        session.Start();

        expect(session.IsEndless).toBe(false);
        expect(session.Moves.Limit).toBe(5);
        expect(session.Timer.Limit).toBe(60);
        expect(session.TargetScore).toBe(500);
        expect(session.Goals).toHaveLength(1);
    });

    it('бесконечные части: ни целей, ни лимитов — матч не заканчивается сам', () => {
        const session = createEndlessGame();

        expect(session.IsEndless).toBe(true);
        expect(session.Moves.Limit).toBe(0);
        expect(session.Timer.Limit).toBe(0);
        expect(session.Timer.IsEnabled).toBe(false);
        expect(session.TargetScore).toBe(0);
        expect(session.Goals).toHaveLength(0);

        for (let index = 0; index < 100; index++) {
            session.Moves.Spend();
        }
        expect(session.Moves.CanSpend()).toBe(true);
        expect(session.CheckEndGame()).toBe(GameResult.None);
    });

    it('бесконечный матч продолжает начислять очки: правила счёта остаются из конфига', () => {
        const config = loadGameConfig();
        const session = createEndlessGame();
        startWithBoard(session, withCells(checkerboard(), [[4, 3, 'B'], [4, 4, 'B'], [4, 5, 'B']]));

        const result = session.ClickCell(4, 4);

        expect(result.Accepted).toBe(true);
        expect(session.Score.Get()).toBe(expectedPoints(config, 3));
        expect(session.CheckEndGame()).toBe(GameResult.None);
    });

    it('конфиг без целей и лимитов даёт тот же бесконечный матч без отдельного вида', () => {
        const session = createGame({ movesLimit: 0, timeLimitSeconds: 0, targetScore: 0 });

        expect(session.IsEndless).toBe(true);
        expect(session.CheckEndGame()).toBe(GameResult.None);
    });

    it('вид матча переезжает в следующий матч: NextLevel, LoadField, RestartLevel', () => {
        const context = createTestContext();
        const first = context.CreateSession(GameMode.Blast, 1, 0, MatchKind.Endless);

        expect(first.IsEndless).toBe(true);
        expect(first.MatchParts).toBeInstanceOf(EndlessMatchParts);

        const next = first.NextLevel();
        expect(next.Level).toBe(2);
        expect(next.IsEndless).toBe(true);
        expect(next.MatchParts).toBeInstanceOf(EndlessMatchParts);

        const loaded = next.LoadField(1);
        expect(loaded.IsEndless).toBe(true);

        const restarted = loaded.RestartLevel();
        expect(restarted.IsEndless).toBe(true);
    });

    it('уровни бесконечного матча растут, но лимиты не возвращаются', () => {
        const session = createEndlessGame(5);

        expect(session.Level).toBe(5);
        expect(session.Config.board.colors).toHaveLength(loadGameConfig().levels.colorsMax);
        expect(session.Moves.Limit).toBe(0);
        expect(session.Timer.Limit).toBe(0);
    });
});
