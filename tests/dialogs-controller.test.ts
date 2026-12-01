import { GameMode } from '../assets/scripts/core/GameMode';
import { DialogsController } from '../assets/scripts/game/dialogs/DialogsController';
import { GAME_MODE_OPTIONS, GameModeOptions } from '../assets/scripts/game/dialogs/GameModeOptions';
import { DialogType, IDialogOptions } from '../assets/scripts/game/dialogs/IDialogManager';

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
        CloseTopDialog: jest.fn(() => true),
        CloseAllDialogs: jest.fn(),
        SetPauseHandler: jest.fn(),
        ClearPauseHandler: jest.fn()
    };
    return { manager, calls };
}

/** Фейк вида главного меню: контроллер только передаёт ему готовые значения. */
function createMenuView(): any {
    return {
        SetTexts: jest.fn(),
        SetModeEnabled: jest.fn(),
        SetOnMode: jest.fn()
    };
}

describe('DialogsController: проверки режимов живут в контроллере, а не в виде', () => {
    it('главное меню получает тексты каталога и флаги доступности', () => {
        const { manager, calls } = createManager();
        const controller = new DialogsController(manager, () => null);
        const view = createMenuView();
        const onSelect = jest.fn();

        expect(controller.OpenMainMenuDialog(onSelect)).toBe(true);
        expect(calls[0].type).toBe(DialogType.MainMenuDialog);
        expect(calls[0].options.PauseGame).toBe(true);
        calls[0].options.Configure(view);

        expect(view.SetTexts).toHaveBeenCalledTimes(1);
        const [hint, blastTitle, match3Title] = view.SetTexts.mock.calls[0];
        expect(hint).toContain('Выберите режим игры');
        expect(blastTitle).toBe(GAME_MODE_OPTIONS[0].Title);
        expect(match3Title).toBe(GAME_MODE_OPTIONS[1].Title);
        expect(view.SetModeEnabled.mock.calls).toEqual([
            [GameMode.Blast, GameModeOptions.IsAvailable(GameMode.Blast)],
            [GameMode.Match3, GameModeOptions.IsAvailable(GameMode.Match3)]
        ]);
        expect(view.SetOnMode).toHaveBeenCalledWith(onSelect);
    });
});
