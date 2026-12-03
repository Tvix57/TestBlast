import { HudController } from '../assets/scripts/game/controllers/HudController';
import { createGame, createHudView } from './helpers';

describe('HudController: подписки на модели сессии и такт времени', () => {
    it('до Start показывает нули, после Start — лимиты сессии', () => {
        const session = createGame({ seed: 1, movesLimit: 5, timeLimitSeconds: 60, targetScore: 500 });
        const view = createHudView();

        new HudController(view, session);

        expect(view.SetTarget).toHaveBeenCalledWith(500);
        expect(view.SetScore).toHaveBeenCalledWith(0);
        expect(view.SetMoves).toHaveBeenLastCalledWith(0, false);
        expect(view.SetTime).toHaveBeenCalledWith(60, 60, true);

        session.Start();

        expect(view.SetMoves).toHaveBeenLastCalledWith(5, true);
    });

    it('счёт и ходы идут событиями моделей, время — только тактом часов', () => {
        const session = createGame({ seed: 2, movesLimit: 4, timeLimitSeconds: 60, targetScore: 500 });
        const view = createHudView();
        const hud = new HudController(view, session);
        session.Start();
        jest.clearAllMocks();

        session.Score.Add(25);
        session.Moves.Spend();
        session.Timer.Start();

        expect(view.SetScore).toHaveBeenCalledWith(25);
        expect(view.SetMoves).toHaveBeenCalledWith(3, true);
        // Время — не событие модели: без такта сцены вид не перерисовывается.
        expect(view.SetTime).not.toHaveBeenCalled();

        hud.RefreshTime();

        expect(view.SetTime).toHaveBeenCalledWith(60, 60, true);
    });

    it('без лимита времени отдаёт нулевой остаток и выключенный таймер', () => {
        const session = createGame({ seed: 5, targetScore: 500 });
        const view = createHudView();
        const hud = new HudController(view, session);
        jest.clearAllMocks();

        hud.RefreshTime();

        expect(view.SetTime).toHaveBeenCalledWith(0, 0, false);
    });

    it('прибавка очков показывается всплывающим числом, старт игры — без прибавки', () => {
        const session = createGame({ seed: 4, targetScore: 500 });
        const view = createHudView();
        new HudController(view, session);
        session.Start();
        expect(view.ShowScoreGain).not.toHaveBeenCalled();

        session.Score.Add(40);
        session.Score.Add(15);

        expect(view.ShowScoreGain).toHaveBeenCalledTimes(2);
        expect(view.ShowScoreGain).toHaveBeenNthCalledWith(1, 40);
        expect(view.ShowScoreGain).toHaveBeenNthCalledWith(2, 15);
    });

    it('Dispose отписывает модели сессии и не трогает вид', () => {
        const session = createGame({ seed: 3, movesLimit: 2, timeLimitSeconds: 60, targetScore: 500 });
        session.Start();
        const view = createHudView();
        const hud = new HudController(view, session);
        hud.Dispose();
        jest.clearAllMocks();

        session.Score.Add(10);
        session.Moves.Spend();
        session.Timer.Expire();

        expect(view.SetScore).not.toHaveBeenCalled();
        expect(view.SetMoves).not.toHaveBeenCalled();
        expect(view.SetTime).not.toHaveBeenCalled();
    });
});
