import { GameMode } from '../assets/scripts/core/GameMode';
import { BlastInstructionsFactory } from '../assets/scripts/core/gameinstructions/GameInstructions';
import { BoosterType } from '../assets/scripts/core/BoosterRules';
import { GameResult, GameState } from '../assets/scripts/core/GameResult';
import { MainSceneController } from '../assets/scripts/game/controllers/MainSceneController';
import {
    checkerboard, createBoardView, createBoostersView, createHudView, createScheduler, createTestContext,
    setBoard, withCells
} from './helpers';

const groupOfThree = withCells(checkerboard(), [[4, 3, 'B'], [4, 4, 'B'], [4, 5, 'B']]);

interface ISceneOptions {
    mainMenu?: boolean;
    startDialog?: boolean;
    pauseDialog?: boolean;
}

function createDialogs(options: ISceneOptions = {}) {
    return {
        OpenMainMenuDialog: jest.fn((onSelect: (mode: GameMode) => void) => options.mainMenu !== false),
        OpenStartDialog: jest.fn((mode: GameMode, onPlay: () => void, onMenu: () => void) => options.startDialog !== false),
        OpenPauseDialog: jest.fn((onResume: () => void, onMenu: () => void) => options.pauseDialog !== false),
        OpenEndDialog: jest.fn((data: any, onRestart: () => void, onMenu: () => void) => true),
        SetPauseHandler: jest.fn((handler: (paused: boolean) => void) => undefined),
        ClearPauseHandler: jest.fn((handler: (paused: boolean) => void) => undefined)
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
        context, dialogs as any, board, hud, scheduler, boosters
    );
    return { context, dialogs, board, hud, boosters, scheduler, controller };
}

type IScene = ReturnType<typeof createScene>;

function selectMode(scene: IScene, mode: GameMode = GameMode.Blast): void {
    const onSelect = scene.dialogs.OpenMainMenuDialog.mock.calls[0][0];
    onSelect(mode);
}

function confirmStart(scene: IScene): void {
    const onPlay = scene.dialogs.OpenStartDialog.mock.calls[0][1];
    onPlay();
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

        expect(scene.dialogs.SetPauseHandler).toHaveBeenCalledTimes(1);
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
        expect(scene.board.SetClickHandler).toHaveBeenCalledTimes(1);
        expect(scene.dialogs.OpenStartDialog).toHaveBeenCalledTimes(1);
        expect(scene.dialogs.OpenStartDialog.mock.calls[0][0]).toBe(GameMode.Blast);
        expect(scene.context.Session.State).toBe(GameState.Waiting);

        confirmStart(scene);

        expect(scene.context.Session.State).toBe(GameState.Playing);
        expect(scene.board.Build).toHaveBeenCalledTimes(1);
        expect(scene.scheduler.Scheduled).not.toBeNull();
        expect(scene.scheduler.Interval).toBe(1);
    });

    it('недоступный режим не создаёт сессию и не запускает матч', () => {
        const scene = createScene();
        scene.controller.Start();

        selectMode(scene, GameMode.Match3);

        expect(scene.dialogs.OpenStartDialog).not.toHaveBeenCalled();
        expect(scene.context.Session).toBeNull();
    });

    it('без главного меню открывается стартовый диалог', () => {
        const scene = createScene({ mainMenu: false });
        scene.controller.Start();

        expect(scene.dialogs.OpenMainMenuDialog).toHaveBeenCalledTimes(1);
        expect(scene.dialogs.OpenStartDialog).toHaveBeenCalledTimes(1);
        expect(scene.context.Session.State).toBe(GameState.Waiting);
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
        const onPause = scene.dialogs.SetPauseHandler.mock.calls[0][0];

        onPause(true);
        expect(scene.context.Session.ClickCell(4, 4).Accepted).toBe(false);

        onPause(false);
        expect(scene.context.Session.ClickCell(4, 4).Accepted).toBe(true);
        expect(scene.hud.SetTime).toHaveBeenCalled();
    });

    it('кнопка паузы открывает диалог, «Продолжить» возвращает ввод', () => {
        const scene = createScene();
        startScene(scene);
        setBoard(scene.context.Session.Board, groupOfThree);
        const onPause = scene.dialogs.SetPauseHandler.mock.calls[0][0];

        expect(scene.controller.OpenPauseDialog()).toBe(true);
        expect(scene.dialogs.OpenPauseDialog).toHaveBeenCalledTimes(1);

        onPause(true);
        expect(scene.context.Session.ClickCell(4, 4).Accepted).toBe(false);

        const onResume = scene.dialogs.OpenPauseDialog.mock.calls[0][0];
        onResume();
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

        const onMenu = scene.dialogs.OpenPauseDialog.mock.calls[0][1];
        onMenu();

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

        const onRestart = scene.dialogs.OpenEndDialog.mock.calls[0][1];
        onRestart();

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

        const onMenu = scene.dialogs.OpenEndDialog.mock.calls[0][2];
        onMenu();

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
            scene.context.Session.Boosters, scene.context.Session.Rules
        );
        expect(scene.boosters.SetClickHandler).toHaveBeenCalledTimes(1);
        const onBoosterClick = scene.boosters.SetClickHandler.mock.calls[0][0];

        onBoosterClick(BoosterType.Bomb);

        expect(scene.boosters.Select).toHaveBeenCalledWith(BoosterType.Bomb);
    });

    it('после перезапуска панель бустеров привязывается к новому матчу', () => {
        const scene = createScene();
        startScene(scene);
        expireByTimer(scene);
        const onRestart = scene.dialogs.OpenEndDialog.mock.calls[0][1];

        onRestart();

        expect(scene.boosters.Bind).toHaveBeenCalledTimes(2);
        expect(scene.boosters.Bind).toHaveBeenLastCalledWith(
            scene.context.Session.Boosters, scene.context.Session.Rules
        );
    });
});


    it('Dispose снимает тик и только свой обработчик паузы', () => {
        const scene = createScene();
        startScene(scene);
        const handler = scene.dialogs.SetPauseHandler.mock.calls[0][0];

        scene.controller.Dispose();

        expect(scene.scheduler.Unscheduled).toBe(scene.scheduler.Scheduled);
        expect(scene.dialogs.ClearPauseHandler).toHaveBeenCalledWith(handler);
    });
