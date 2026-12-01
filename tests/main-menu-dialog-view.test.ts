import { GameMode } from '../assets/scripts/core/GameMode';
import { GAME_MODE_OPTIONS } from '../assets/scripts/game/dialogs/GameModeOptions';
import { MainMenuDialogView } from '../assets/scripts/game/dialogs/MainMenuDialogView';
import { TextUtil } from '../assets/scripts/game/dialogs/TextUtil';

function createNode(): any {
    return { on: jest.fn(), off: jest.fn(), isValid: true, opacity: 255 };
}

function createView(): any {
    const view: any = new MainMenuDialogView();
    view.node = { active: true };
    view.mask = null;
    view.panel = null;
    view.titleLabel = null;
    view.hintLabel = { string: '' };
    view.blastButton = { interactable: false, node: createNode() };
    view.match3Button = { interactable: false, node: createNode() };
    view.blastLabel = { string: '', node: createNode() };
    view.match3Label = { string: '', node: createNode() };
    return view;
}

describe('MainMenuDialogView: захват выбора режима и отображение', () => {
    it('SetTexts показывает тексты, подготовленные контроллером', () => {
        const view = createView();

        view.SetTexts(TextUtil.BuildModeHint(GAME_MODE_OPTIONS), 'ВЗРЫВ ТАЙЛОВ', 'МАТЧ-3');

        expect(view.hintLabel.string).toContain('Выберите режим игры');
        expect(view.blastLabel.string).toBe('ВЗРЫВ ТАЙЛОВ');
        expect(view.match3Label.string).toBe('МАТЧ-3');
    });

    it('SetModeEnabled показывает решение контроллера о доступности', () => {
        const view = createView();

        view.SetModeEnabled(GameMode.Blast, true);
        view.SetModeEnabled(GameMode.Match3, false);

        expect(view.blastButton.interactable).toBe(true);
        expect(view.match3Button.interactable).toBe(false);
        expect(view.blastLabel.node.opacity).toBe(255);
        expect(view.match3Label.node.opacity).toBe(120);

        view.SetModeEnabled(GameMode.Match3, true);

        expect(view.match3Button.interactable).toBe(true);
        expect(view.match3Label.node.opacity).toBe(255);
    });

    it('клик по кнопке запускает режим этой кнопки и закрывает меню', () => {
        const view = createView();
        const onMode = jest.fn();
        view.SetOnMode(onMode);
        view.onLoad();

        expect(view.blastButton.node.on).toHaveBeenCalledWith('click', view.onBlastClick, view);
        expect(view.match3Button.node.on).toHaveBeenCalledWith('click', view.onMatch3Click, view);

        view.onMatch3Click();

        expect(onMode).toHaveBeenCalledWith(GameMode.Match3);
        expect(view.node.active).toBe(false);
    });

    it('повторный клик не дублирует запуск режима', () => {
        const view = createView();
        const onMode = jest.fn();
        view.SetOnMode(onMode);

        view.onBlastClick();
        view.onMatch3Click();

        expect(onMode).toHaveBeenCalledTimes(1);
        expect(onMode).toHaveBeenCalledWith(GameMode.Blast);
    });

    it('вид не проверяет доступность режима — это дело контроллера', () => {
        const view = createView();
        const onMode = jest.fn();
        view.SetOnMode(onMode);
        view.SetModeEnabled(GameMode.Match3, false);

        view.onMatch3Click();

        expect(onMode).toHaveBeenCalledWith(GameMode.Match3);
    });

    it('подписка снимается с обеих кнопок при разрушении вида', () => {
        const view = createView();
        view.onLoad();

        view.onDestroy();

        expect(view.blastButton.node.off).toHaveBeenCalledWith('click', view.onBlastClick, view);
        expect(view.match3Button.node.off).toHaveBeenCalledWith('click', view.onMatch3Click, view);
    });

    it('без кнопок и меток в префабе вид загружается и разрушается без ошибок', () => {
        const view = createView();
        view.blastButton = null;
        view.match3Button = null;
        view.blastLabel = null;
        view.match3Label = null;

        expect(() => view.onLoad()).not.toThrow();
        expect(() => view.SetTexts('hint', 'blast', 'match3')).not.toThrow();
        expect(() => view.SetModeEnabled(GameMode.Match3, false)).not.toThrow();
        expect(() => view.onDestroy()).not.toThrow();
    });
});
