import { GameMode } from '../assets/scripts/core/GameMode';
import { BlastInstructionsFactory, Match3InstructionsFactory } from '../assets/scripts/core/gameinstructions/GameInstructions';
import { BoosterType } from '../assets/scripts/core/BoosterRules';
import { GameResult, GameState } from '../assets/scripts/core/GameResult';
import { MatchKind } from '../assets/scripts/core/MatchParts';
import { MainSceneController } from '../assets/scripts/game/controllers/MainSceneController';
import {
    checkerboard, createBoardView, createBoostersView, createHudView, createLogger, createScheduler,
    createTestContext, setBoard, withCells
} from './helpers';

const groupOfThree = withCells(checkerboard(), [[4, 3, 'B'], [4, 4, 'B'], [4, 5, 'B']]);

interface ISceneOptions {
    mainMenu?: boolean;
    startDialog?: boolean;
    pauseDialog?: boolean;
}

function createDialogs(options: ISceneOptions = {}) {
    return {
        OpenMainMenuDialog: jest.fn((
            onSelect: (mode: GameMode, kind: MatchKind) => void,
            _kind: MatchKind = MatchKind.Config
        ) => options.mainMenu !== false),
        OpenStartDialog: jest.fn((mode: GameMode, actions: any) => options.startDialog !== false),
        OpenPauseDialog: jest.fn((actions: any) => options.pauseDialog !== false),
        OpenEndDialog: jest.fn((data: any, actions: any) => true),
        AddHandler: jest.fn((handler: any) => undefined),
        RemoveHandler: jest.fn((handler: any) => undefined)
    };
}

function createScene(options: ISceneOptions = {}) {
    const context = createTestContext();
    const dialogs = createDialogs(options);
    const board = createBoardView();
    const hud = createHudView();
    const boosters = createBoostersView();
    const scheduler = createScheduler();
    const controller = new MainSceneController(
        context, dialogs as any, board, hud, scheduler, boosters, createLogger()
    );
    return { context, dialogs, board, hud, boosters, scheduler, controller };
}

type IScene = ReturnType<typeof createScene>;

function selectMode(scene: IScene, mode: GameMode = GameMode.Blast, kind: MatchKind = MatchKind.Config): void {
    const call = scene.dialogs.OpenMainMenuDialog.mock.calls[
        scene.dialogs.OpenMainMenuDialog.mock.calls.length - 1
    ];
    const onSelect = call[0];
    onSelect(mode, kind);
}

function confirmStart(scene: IScene): void {
    const actions = scene.dialogs.OpenStartDialog.mock.calls[0][1];
    actions.OnConfirm();
}

function startScene(scene: IScene): void {
    scene.controller.Start();
    selectMode(scene);
    confirmStart(scene);
}

function expireByTimer(scene: IScene): void {
    scene.context.Session.Timer.Expire();
    (scene.scheduler.Scheduled as () => void)();
}

describe('MainSceneController: биндинг сцены через контроллер', () => {
    it('Start открывает меню без сессии, режим создаёт матч, «Играть» — старт', () => {
        const scene = createScene();
        scene.controller.Start();

        expect(scene.dialogs.AddHandler).toHaveBeenCalledTimes(1);
        expect(scene.dialogs.OpenMainMenuDialog).toHaveBeenCalledTimes(1);
        expect(scene.dialogs.OpenStartDialog).not.toHaveBeenCalled();
        expect(scene.context.Session).toBeNull();
        expect(scene.board.Init).not.toHaveBeenCalled();

        selectMode(scene);

        expect(scene.context.HasSession).toBe(true);
        expect(scene.context.Session.GetInstructionsFactory())
            .toBeInstanceOf(BlastInstructionsFactory);
        expect(scene.board.Init).toHaveBeenCalledWith(
            scene.context.Session.Board,
            scene.context.Session.Config.animation
        );
        expect(scene.hud.Bind).toHaveBeenCalledWith(scene.context.Session);
        expect(scene.board.AddHandler).toHaveBeenCalledTimes(1);
        expect(scene.dialogs.OpenStartDialog).toHaveBeenCalledTimes(1);
        expect(scene.dialogs.OpenStartDialog.mock.calls[0][0]).toBe(GameMode.Blast);
        expect(scene.context.Session.State).toBe(GameState.Waiting);

        confirmStart(scene);

        expect(scene.context.Session.State).toBe(GameState.Playing);
        expect(scene.board.Build).toHaveBeenCalledTimes(1);
        expect(scene.scheduler.Scheduled).not.toBeNull();
        expect(scene.scheduler.Interval).toBe(scene.context.Session.Config.animation.hud.tickSeconds);
    });

    it('неизвестный режим не создаёт сессию и не запускает матч', () => {
        const scene = createScene();
        scene.controller.Start();

        selectMode(scene, 99 as GameMode);

        expect(scene.dialogs.OpenStartDialog).not.toHaveBeenCalled();
        expect(scene.context.Session).toBeNull();
    });

    it('режим match-3 включён: создаёт сессию match-3 и стартовый диалог своего режима', () => {
        const scene = createScene();
        scene.controller.Start();

        selectMode(scene, GameMode.Match3);

        expect(scene.context.HasSession).toBe(true);
        expect(scene.context.Session.GetInstructionsFactory()).toBeInstanceOf(Match3InstructionsFactory);
        expect(scene.dialogs.OpenStartDialog).toHaveBeenCalledTimes(1);
        expect(scene.dialogs.OpenStartDialog.mock.calls[0][0]).toBe(GameMode.Match3);
        expect(scene.context.Session.State).toBe(GameState.Waiting);
    });

    it('без главного меню открывается стартовый диалог', () => {
        const scene = createScene({ mainMenu: false });
        scene.controller.Start();

        expect(scene.dialogs.OpenMainMenuDialog).toHaveBeenCalledTimes(1);
        expect(scene.dialogs.OpenStartDialog).toHaveBeenCalledTimes(1);
        expect(scene.context.Session.State).toBe(GameState.Waiting);
    });

    it('бесконечный вид матча создаёт сессию без целей и лимитов и остаётся в меню', () => {
        const scene = createScene();
        scene.controller.Start();

        expect(scene.dialogs.OpenMainMenuDialog.mock.calls[0][1]).toBe(MatchKind.Config);

        selectMode(scene, GameMode.Blast, MatchKind.Endless);

        const session = scene.context.Session;
        expect(session.IsEndless).toBe(true);
        expect(session.MatchLimits.MovesLimit).toBe(0);
        expect(session.MatchLimits.TimeLimitSeconds).toBe(0);

        confirmStart(scene);
        expect(session.Moves.CanSpend()).toBe(true);
        expect(session.CheckEndGame()).toBe(GameResult.None);

        scene.controller.OpenPauseDialog();
        const pauseActions = scene.dialogs.OpenPauseDialog.mock.calls[0][0];
        pauseActions.OnMenu();

        expect(scene.dialogs.OpenMainMenuDialog).toHaveBeenCalledTimes(2);
        expect(scene.dialogs.OpenMainMenuDialog.mock.calls[1][1]).toBe(MatchKind.Endless);

        selectMode(scene, GameMode.Blast, MatchKind.Endless);
        expect(scene.context.Session.IsEndless).toBe(true);
    });

    it('если меню и стартовый диалог не открылись, матч стартует сразу', () => {
        const scene = createScene({ mainMenu: false, startDialog: false });

        scene.controller.Start();

        expect(scene.context.Session.State).toBe(GameState.Playing);
        expect(scene.board.Build).toHaveBeenCalledTimes(1);
    });

    it('выбор режима сразу запускает матч, если стартовый диалог не открылся', () => {
        const scene = createScene({ startDialog: false });
        scene.controller.Start();
        selectMode(scene);

        expect(scene.context.Session.State).toBe(GameState.Playing);
        expect(scene.board.Build).toHaveBeenCalledTimes(1);
    });

    it('пауза останавливает ввод, снятие паузы возвращает его', () => {
        const scene = createScene();
        startScene(scene);
        setBoard(scene.context.Session.Board, groupOfThree);
        const onPause = scene.dialogs.AddHandler.mock.calls[0][0];

        onPause.OnPauseChanged(true);
        expect(scene.context.Session.ClickCell(4, 4).Accepted).toBe(false);

        onPause.OnPauseChanged(false);
        expect(scene.context.Session.ClickCell(4, 4).Accepted).toBe(true);
        expect(scene.hud.RefreshTime).toHaveBeenCalled();
    });

    it('кнопка паузы открывает диалог, «Продолжить» возвращает ввод', () => {
        const scene = createScene();
        startScene(scene);
        setBoard(scene.context.Session.Board, groupOfThree);
        const onPause = scene.dialogs.AddHandler.mock.calls[0][0];

        expect(scene.controller.OpenPauseDialog()).toBe(true);
        expect(scene.dialogs.OpenPauseDialog).toHaveBeenCalledTimes(1);

        onPause.OnPauseChanged(true);
        expect(scene.context.Session.ClickCell(4, 4).Accepted).toBe(false);

        const actions = scene.dialogs.OpenPauseDialog.mock.calls[0][0];
        actions.OnConfirm();
        expect(scene.context.Session.ClickCell(4, 4).Accepted).toBe(true);
    });

    it('вне матча кнопка паузы не открывает диалог', () => {
        const scene = createScene();
        scene.controller.Start();

        expect(scene.controller.OpenPauseDialog()).toBe(false);
        expect(scene.dialogs.OpenPauseDialog).not.toHaveBeenCalled();
    });

    it('«В главное меню» из паузы очищает матч и создаёт новый после выбора режима', () => {
        const scene = createScene();
        startScene(scene);
        const previous = scene.context.Session;
        const level = previous.Level;
        const variant = previous.FieldVariant;
        scene.controller.OpenPauseDialog();

        const pauseActions = scene.dialogs.OpenPauseDialog.mock.calls[0][0];
        pauseActions.OnMenu();

        expect(scene.context.Session).toBeNull();
        expect(scene.dialogs.OpenMainMenuDialog).toHaveBeenCalledTimes(2);
        expect(scene.board.Init).toHaveBeenCalledTimes(1);

        selectMode(scene);

        expect(scene.context.Session).not.toBe(previous);
        expect(scene.context.Session.Level).toBe(level);
        expect(scene.context.Session.FieldVariant).toBe(variant + 1);
        expect(scene.context.Session.State).toBe(GameState.Waiting);
        expect(scene.board.Init).toHaveBeenCalledTimes(2);
    });

    it('истечение таймера завершает матч, снимает тик и открывает финальный диалог', () => {
        const scene = createScene();
        startScene(scene);

        expireByTimer(scene);

        expect(scene.context.Session.State).toBe(GameState.Finished);
        expect(scene.dialogs.OpenEndDialog).toHaveBeenCalledTimes(1);
        expect(scene.dialogs.OpenEndDialog.mock.calls[0][0].Result).toBe(GameResult.Lose);
        expect(scene.scheduler.Unscheduled).toBe(scene.scheduler.Scheduled);
    });

    it('«Заново» после поражения перезапускает уровень с новым вариантом поля', () => {
        const scene = createScene();
        startScene(scene);
        const finished = scene.context.Session;
        const level = finished.Level;
        const variant = finished.FieldVariant;
        expireByTimer(scene);

        const endActions = scene.dialogs.OpenEndDialog.mock.calls[0][1];
        endActions.OnConfirm();

        expect(scene.context.Session).not.toBe(finished);
        expect(scene.context.Session.Level).toBe(level);
        expect(scene.context.Session.FieldVariant).toBe(variant + 1);
        expect(scene.context.Session.State).toBe(GameState.Playing);
        expect(scene.board.Build).toHaveBeenCalledTimes(2);
        expect(scene.hud.Bind).toHaveBeenLastCalledWith(scene.context.Session);
    });

    it('«В главное меню» после финального диалога возвращает в меню выбора режима', () => {
        const scene = createScene();
        startScene(scene);
        const previous = scene.context.Session;
        const level = previous.Level;
        const variant = previous.FieldVariant;
        expireByTimer(scene);

        const endActions = scene.dialogs.OpenEndDialog.mock.calls[0][1];
        endActions.OnMenu();

        expect(scene.context.Session).toBeNull();
        expect(scene.dialogs.OpenMainMenuDialog).toHaveBeenCalledTimes(2);
        expect(scene.board.Init).toHaveBeenCalledTimes(1);

        selectMode(scene);

        expect(scene.context.Session.Level).toBe(level);
        expect(scene.context.Session.FieldVariant).toBe(variant + 1);
        expect(scene.context.Session.State).toBe(GameState.Waiting);
    });

    it('финальный диалог получает остаток времени при включённом лимите', () => {
        const scene = createScene();
        startScene(scene);
        expireByTimer(scene);

        const data = scene.dialogs.OpenEndDialog.mock.calls[0][0];

        expect(data.MovesLimit).toBeGreaterThan(0);
        expect(data.TimeLimit).toBeGreaterThan(0);
        expect(data.TimeLeft).toBe(0);
    });

    it('LoadField переключает вариант поля и сразу начинает новый матч', () => {
        const scene = createScene();
        startScene(scene);

        scene.controller.LoadField(1);

        expect(scene.context.Session.FieldVariant).toBe(1);
        expect(scene.context.Session.State).toBe(GameState.Playing);
        expect(scene.board.Build).toHaveBeenCalledTimes(2);
    });

    it('Start связывает панель бустеров с матчем и её клики', () => {
        const scene = createScene();
        startScene(scene);

        expect(scene.boosters.Bind).toHaveBeenCalledWith(
            scene.context.Session.Boosters, scene.context.Session.Rules.GetBoosters()
        );
        expect(scene.boosters.AddHandler).toHaveBeenCalledTimes(1);
        const boosterHandler = scene.boosters.AddHandler.mock.calls[0][0];

        boosterHandler.OnBoosterClick(BoosterType.Bomb);

        expect(scene.boosters.Select).toHaveBeenCalledWith(BoosterType.Bomb);
    });

    it('после перезапуска панель бустеров привязывается к новому матчу', () => {
        const scene = createScene();
        startScene(scene);
        expireByTimer(scene);
        const endActions = scene.dialogs.OpenEndDialog.mock.calls[0][1];

        endActions.OnConfirm();

        expect(scene.boosters.Bind).toHaveBeenCalledTimes(2);
        expect(scene.boosters.Bind).toHaveBeenLastCalledWith(
            scene.context.Session.Boosters, scene.context.Session.Rules.GetBoosters()
        );
    });
});


    it('Dispose снимает тик и только свой обработчик паузы', () => {
        const scene = createScene();
        startScene(scene);
        const handler = scene.dialogs.AddHandler.mock.calls[0][0];

        scene.controller.Dispose();

        expect(scene.scheduler.Unscheduled).toBe(scene.scheduler.Scheduled);
        expect(scene.dialogs.RemoveHandler).toHaveBeenCalledWith(handler);
    });

    it('новый матч снимает прежнюю игру с каналов бустеров и доски', () => {
        const scene = createScene();
        startScene(scene);
        const firstGame = scene.boosters.AddHandler.mock.calls[0][0];

        expireByTimer(scene);
        const endActions = scene.dialogs.OpenEndDialog.mock.calls[0][1];
        endActions.OnConfirm();

        expect(scene.boosters.RemoveHandler).toHaveBeenCalledWith(firstGame);
        expect(scene.board.RemoveHandler).toHaveBeenCalledWith(firstGame);
        expect(scene.boosters.AddHandler).toHaveBeenCalledTimes(2);
        expect(scene.boosters.AddHandler.mock.calls[1][0]).not.toBe(firstGame);
    });

    it('SuspendTimer снимает тик, ResumeTimer ставит его снова', () => {
        const scene = createScene();
        startScene(scene);
        const scheduled = scene.scheduler.Scheduled;

        scene.controller.SuspendTimer();
        expect(scene.scheduler.Unscheduled).toBe(scheduled);

        scene.controller.ResumeTimer();
        expect(scene.scheduler.ScheduleCount).toBe(2);
    });

    it('такт часов перерисовывает время в HUD через контроллер', () => {
        const scene = createScene();
        startScene(scene);
        jest.clearAllMocks();

        (scene.scheduler.Scheduled as () => void)();

        expect(scene.hud.RefreshTime).toHaveBeenCalledTimes(1);
    });

    it('вне матча ResumeTimer тик не ставит', () => {
        const scene = createScene();
        scene.controller.Start();

        scene.controller.ResumeTimer();

        expect(scene.scheduler.ScheduleCount).toBe(0);
    });

    it('без сессии пауза, поле и финал ничего не меняют', () => {
        const scene = createScene();
        scene.controller.Start();
        jest.clearAllMocks();

        scene.controller.OnPauseChanged(true);
        scene.controller.OnPauseChanged(false);
        scene.controller.LoadField(1);
        scene.controller.OnMatchEnded(GameResult.Win);

        expect(scene.context.Session).toBeNull();
        expect(scene.scheduler.ScheduleCount).toBe(0);
        expect(scene.dialogs.OpenEndDialog).not.toHaveBeenCalled();
        expect(scene.dialogs.OpenMainMenuDialog).not.toHaveBeenCalled();
    });
