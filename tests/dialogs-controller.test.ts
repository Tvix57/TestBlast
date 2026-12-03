import { GameMode } from '../assets/scripts/core/GameMode';
import { MatchKind } from '../assets/scripts/core/MatchParts';
import { DialogsController } from '../assets/scripts/game/dialogs/DialogsController';
import { GAME_MODE_OPTIONS, GameModeOptions } from '../assets/scripts/game/dialogs/GameModeOptions';
import { DialogType, IDialogOptions } from '../assets/scripts/game/dialogs/IDialogManager';
import { MATCH_KIND_OPTIONS } from '../assets/scripts/game/dialogs/MatchKindOptions';
import { createGame } from './helpers';

interface IOpenCall {
    type: DialogType;
    options: IDialogOptions;
}

/** Фейк менеджера диалогов: запоминает тип и настройки открытого окна. */
function createManager(): { manager: any; calls: IOpenCall[] } {
    const calls: IOpenCall[] = [];
    const manager = {
        OpenDialog: jest.fn((type: DialogType, options: IDialogOptions = {}) => {
            calls.push({ type, options });
            return true;
        }),
        CloseAllDialogs: jest.fn(),
        AddHandler: jest.fn(),
        RemoveHandler: jest.fn()
    };
    return { manager, calls };
}

/** Фейк вида главного меню: контроллер только передаёт ему готовые значения. */
function createMenuView(): any {
    return {
        SetTexts: jest.fn(),
        SetModeTitle: jest.fn(),
        SetModeEnabled: jest.fn(),
        SetMatchKind: jest.fn()
    };
}

describe('DialogsController: проверки режимов живут в контроллере, а не в виде', () => {
    it('главное меню получает тексты каталога, флаги доступности и вид матча', () => {
        const { manager, calls } = createManager();
        const controller = new DialogsController(manager, { Session: null });
        const view = createMenuView();
        const onSelect = jest.fn();

        expect(controller.OpenMainMenuDialog(onSelect)).toBe(true);
        expect(calls[0].type).toBe(DialogType.MainMenuDialog);
        expect(calls[0].options.PauseGame).toBe(true);
        expect(calls[0].options.OnSelectMode).toBe(onSelect);
        calls[0].options.Configure(view);

        expect(view.SetTexts).toHaveBeenCalledTimes(1);
        const [hint, kindTitle] = view.SetTexts.mock.calls[0];
        expect(hint).toContain('Выберите режим игры');
        expect(hint).toContain('Вид матча:');
        MATCH_KIND_OPTIONS.forEach((option) => {
            expect(hint).toContain(option.Title + ' — ' + option.Description);
        });
        expect(kindTitle).toBe(MATCH_KIND_OPTIONS[1].Title);
        expect(view.SetModeTitle.mock.calls).toEqual(
            GAME_MODE_OPTIONS.map((option) => [option.Mode, option.Title])
        );
        expect(view.SetModeEnabled.mock.calls).toEqual(
            GAME_MODE_OPTIONS.map((option) => [option.Mode, GameModeOptions.IsAvailable(option.Mode)])
        );
        expect(view.SetMatchKind).toHaveBeenCalledWith(MatchKind.Config);
    });

    it('меню показывает тот вид матча, который выбрал игрок в прошлый раз', () => {
        const { manager, calls } = createManager();
        const controller = new DialogsController(manager, { Session: null });
        const view = createMenuView();

        controller.OpenMainMenuDialog(jest.fn(), MatchKind.Endless);
        calls[0].options.Configure(view);

        expect(view.SetMatchKind).toHaveBeenCalledWith(MatchKind.Endless);
    });
});

describe('DialogsController: действия окна приходят одним объектом', () => {
    it('стартовый диалог получает заголовок режима и готовые действия', () => {
        const { manager, calls } = createManager();
        const controller = new DialogsController(manager, { Session: null });
        const view: any = { SetTexts: jest.fn() };
        const actions = { OnConfirm: jest.fn(), OnMenu: jest.fn() };

        expect(controller.OpenStartDialog(GameMode.Blast, actions)).toBe(true);
        expect(calls[0].type).toBe(DialogType.StartDialog);
        expect(calls[0].options.Actions).toBe(actions);
        calls[0].options.Configure(view);

        expect(view.SetTexts.mock.calls[0][0]).toBe(GAME_MODE_OPTIONS[0].Title);
    });

    it('стартовый диалог match-3 получает заголовок режима и правила свайпа', () => {
        const { manager, calls } = createManager();
        const game = createGame({ mode: GameMode.Match3, targetScore: 500 });
        const controller = new DialogsController(manager, { Session: game });
        const view: any = { SetTexts: jest.fn() };

        expect(controller.OpenStartDialog(GameMode.Match3, { OnConfirm: jest.fn(), OnMenu: jest.fn() })).toBe(true);
        calls[0].options.Configure(view);

        const [title, rules] = view.SetTexts.mock.calls[0];
        expect(title).toBe(GAME_MODE_OPTIONS[1].Title);
        expect(rules).toContain('Свайпайте соседние тайлы');
    });

    it('финальный диалог получает данные и готовые действия', () => {
        const { manager, calls } = createManager();
        const controller = new DialogsController(manager, { Session: null });
        const view: any = { SetButtons: jest.fn(), SetResult: jest.fn() };
        const actions = { OnConfirm: jest.fn(), OnMenu: jest.fn() };
        const data: any = { Result: 1 };

        expect(controller.OpenEndDialog(data, actions)).toBe(true);
        expect(calls[0].options.Actions).toBe(actions);
        calls[0].options.Configure(view);

        expect(view.SetButtons).toHaveBeenCalledWith('ЗАНОВО', 'В ГЛАВНОЕ МЕНЮ');
        expect(view.SetResult).toHaveBeenCalledWith(data);
    });

    it('канал паузы передаётся менеджеру без обёрток', () => {
        const { manager } = createManager();
        const controller = new DialogsController(manager, { Session: null });
        const handler = { OnPauseChanged: jest.fn() };

        controller.AddHandler(handler);
        controller.RemoveHandler(handler);

        expect(manager.AddHandler).toHaveBeenCalledWith(handler);
        expect(manager.RemoveHandler).toHaveBeenCalledWith(handler);
    });

    it('окно паузы само удерживает игру на паузе и получает действия', () => {
        const { manager, calls } = createManager();
        const controller = new DialogsController(manager, { Session: null });
        const view: any = { SetTexts: jest.fn() };
        const actions = { OnConfirm: jest.fn(), OnMenu: jest.fn() };

        expect(controller.OpenPauseDialog(actions)).toBe(true);
        expect(calls[0].type).toBe(DialogType.PauseDialog);
        expect(calls[0].options.PauseGame).toBe(true);
        expect(calls[0].options.CloseOnBackground).toBe(false);
        expect(calls[0].options.Actions).toBe(actions);
        calls[0].options.Configure(view);

        expect(view.SetTexts.mock.calls[0]).toEqual([
            'ПАУЗА', 'Матч приостановлен.', 'ПРОДОЛЖИТЬ', 'В ГЛАВНОЕ МЕНЮ'
        ]);
        expect(actions.OnConfirm).not.toHaveBeenCalled();
        expect(actions.OnMenu).not.toHaveBeenCalled();
    });
});
