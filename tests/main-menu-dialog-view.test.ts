import { GameMode } from '../assets/scripts/core/GameMode';
import { MatchKind } from '../assets/scripts/core/MatchParts';
import { GAME_MODE_OPTIONS } from '../assets/scripts/game/dialogs/GameModeOptions';
import { DialogType } from '../assets/scripts/game/dialogs/IDialogManager';
import { MainMenuDialogView } from '../assets/scripts/game/dialogs/MainMenuDialogView';
import { MATCH_KIND_OPTIONS } from '../assets/scripts/game/dialogs/MatchKindOptions';
import { TextUtil } from '../assets/scripts/game/dialogs/TextUtil';
import { createEventNode } from './helpers';

function createNode(): any {
    return { on: jest.fn(), off: jest.fn(), isValid: true, opacity: 255 };
}

function createView(): any {
    const view: any = new MainMenuDialogView();
    view.node = createEventNode();
    view.mask = null;
    view.panel = null;
    view.hintLabel = { string: '' };
    view.blastButton = { interactable: false, node: createNode() };
    view.match3Button = { interactable: false, node: createNode() };
    view.blastLabel = { string: '', node: createNode() };
    view.match3Label = { string: '', node: createNode() };
    view.endlessLabel = { string: '', node: createNode() };
    view.endlessToggle = { isChecked: false };
    return view;
}

/** Выбор режима приезжает окну в опциях: вид не хранит своего поля-колбэка. */
function selectModeOn(view: any, onSelect: (mode: GameMode, kind: MatchKind) => void): void {
    view.SetOpenInfo(DialogType.MainMenuDialog, { OnSelectMode: onSelect });
}

describe('MainMenuDialogView: захват выбора режима и отображение', () => {
    it('SetTexts показывает подсказку и заголовок вида матча из каталога', () => {
        const view = createView();

        view.SetTexts(
            TextUtil.BuildModeHint(GAME_MODE_OPTIONS),
            MATCH_KIND_OPTIONS[1].Title
        );

        expect(view.hintLabel.string).toContain('Выберите режим игры');
        expect(view.endlessLabel.string).toBe(MATCH_KIND_OPTIONS[1].Title);
    });

    it('SetModeTitle раскладывает заголовки каталога по кнопкам своих режимов', () => {
        const view = createView();

        GAME_MODE_OPTIONS.forEach((option) => view.SetModeTitle(option.Mode, option.Title));

        expect(view.blastLabel.string).toBe(GAME_MODE_OPTIONS[0].Title);
        expect(view.match3Label.string).toBe(GAME_MODE_OPTIONS[1].Title);

        view.SetModeTitle(99 as GameMode, 'НЕИЗВЕСТНО');

        expect(view.blastLabel.string).toBe(GAME_MODE_OPTIONS[0].Title);
        expect(view.match3Label.string).toBe(GAME_MODE_OPTIONS[1].Title);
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

    it('SetMatchKind выставляет чекбокс по решению контроллера', () => {
        const view = createView();

        view.SetMatchKind(MatchKind.Endless);
        expect(view.endlessToggle.isChecked).toBe(true);

        view.SetMatchKind(MatchKind.Config);
        expect(view.endlessToggle.isChecked).toBe(false);
    });

    it('клик по кнопке запускает режим этой кнопки и закрывает меню', () => {
        const view = createView();
        const onMode = jest.fn();
        selectModeOn(view, onMode);
        view.onLoad();

        expect(view.blastButton.node.on).toHaveBeenCalledWith('click', view.onBlastClick, view);
        expect(view.match3Button.node.on).toHaveBeenCalledWith('click', view.onMatch3Click, view);

        view.onMatch3Click();

        expect(onMode).toHaveBeenCalledWith(GameMode.Match3, MatchKind.Config);
        expect(view.node.active).toBe(false);
    });

    it('включённый чекбокс отправляет бесконечный вид матча', () => {
        const view = createView();
        const onMode = jest.fn();
        selectModeOn(view, onMode);
        view.SetMatchKind(MatchKind.Endless);

        view.onBlastClick();

        expect(onMode).toHaveBeenCalledWith(GameMode.Blast, MatchKind.Endless);
    });

    it('повторный клик не дублирует запуск режима', () => {
        const view = createView();
        const onMode = jest.fn();
        selectModeOn(view, onMode);

        view.onBlastClick();
        view.onMatch3Click();

        expect(onMode).toHaveBeenCalledTimes(1);
        expect(onMode).toHaveBeenCalledWith(GameMode.Blast, MatchKind.Config);
    });

    it('вид не проверяет доступность режима — это дело контроллера', () => {
        const view = createView();
        const onMode = jest.fn();
        selectModeOn(view, onMode);
        view.SetModeEnabled(GameMode.Match3, false);

        view.onMatch3Click();

        expect(onMode).toHaveBeenCalledWith(GameMode.Match3, MatchKind.Config);
    });

    it('подписка снимается с обеих кнопок при разрушении вида', () => {
        const view = createView();
        view.onLoad();

        view.onDestroy();

        expect(view.blastButton.node.off).toHaveBeenCalledWith('click', view.onBlastClick, view);
        expect(view.match3Button.node.off).toHaveBeenCalledWith('click', view.onMatch3Click, view);
    });

    it('без кнопок, меток и чекбокса в префабе вид загружается и разрушается без ошибок', () => {
        const view = createView();
        view.blastButton = null;
        view.match3Button = null;
        view.blastLabel = null;
        view.match3Label = null;
        view.endlessLabel = null;
        view.endlessToggle = null;

        expect(() => view.onLoad()).not.toThrow();
        expect(() => view.SetTexts('hint', 'endless')).not.toThrow();
        expect(() => view.SetModeTitle(GameMode.Match3, 'МАТЧ-3')).not.toThrow();
        expect(() => view.SetModeEnabled(GameMode.Match3, false)).not.toThrow();
        expect(() => view.SetMatchKind(MatchKind.Endless)).not.toThrow();
        expect(() => view.onDestroy()).not.toThrow();
    });
});
