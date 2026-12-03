import { DialogView } from '../assets/scripts/game/dialogs/DialogView';
import { DialogType, IDialogActions } from '../assets/scripts/game/dialogs/IDialogManager';
import { AnimationUtil } from '../assets/scripts/game/ui/AnimationUtil';
import { createEventNode } from './helpers';

function createView(): any {
    const view: any = new DialogView();
    view.node = createEventNode();
    view.mask = null;
    view.panel = null;
    return view;
}

/** Действия окна, как их собирает контроллер: пишут в журнал порядок вызовов. */
function createActions(order: string[]): IDialogActions {
    return {
        OnConfirm: () => order.push('confirm'),
        OnMenu: () => order.push('menu')
    };
}

/** Заглушка менеджера окон: подписана на запрос закрытия и сразу сообщает о закрытии. */
function hostClose(view: any, order: string[]): void {
    view.node.on(DialogView.CLOSE_REQUEST, (dialog: any, onClosed?: () => void) => {
        order.push('close');
        if (onClosed) {
            onClosed();
        }
    }, null);
}

describe('DialogView: показ и скрытие', () => {
    it('Show готовит маску и панель по конфигу, пришедшему от контроллера', () => {
        const view = createView();
        view.mask = { opacity: 255 };
        view.panel = { scale: 1, opacity: 255 };
        view.SetAnimation({
            maskFade: 0.11,
            openDuration: 0.21,
            openEasing: 'openEase',
            closeDuration: 0.31,
            closeEasing: 'closeEase'
        });

        view.Show();

        expect(view.node.active).toBe(true);
        expect(view.mask.opacity).toBe(0);
        expect(view.panel.scale).toBe(AnimationUtil.DIALOG_PANEL_OPEN_SCALE);
        expect(view.panel.opacity).toBe(0);
    });

    it('Show без маски и панели не падает — в префабе может не быть виджетов', () => {
        const view = createView();

        expect(() => view.Show()).not.toThrow();
        expect(view.node.active).toBe(true);
    });

    it('Hide без панели сразу гасит окно и зовёт колбэк', () => {
        const view = createView();
        const onHidden = jest.fn();

        view.Hide(onHidden);

        expect(view.node.active).toBe(false);
        expect(onHidden).toHaveBeenCalledTimes(1);
    });

    it('Hide неактивного окна зовёт колбэк без анимации', () => {
        const view = createView();
        const onHidden = jest.fn();
        view.node.active = false;

        view.Hide(onHidden);

        expect(onHidden).toHaveBeenCalledTimes(1);
    });

    it('Hide с панелью гасит окно по завершении твина', () => {
        const view = createView();
        view.panel = { scale: 1, opacity: 255 };
        const onHidden = jest.fn();

        view.Hide(onHidden);

        expect(view.node.active).toBe(false);
        expect(onHidden).toHaveBeenCalledTimes(1);
    });
});

describe('DialogView: порядок подтверждения и закрытия', () => {
    it('действие выполняется после закрытия диалога', () => {
        const view = createView();
        const order: string[] = [];
        hostClose(view, order);
        view.SetOpenInfo(DialogType.StartDialog, { Actions: createActions(order) });

        view.confirm();

        expect(order).toEqual(['close', 'confirm']);
    });

    it('повторный confirm не дублирует действие', () => {
        const view = createView();
        const order: string[] = [];
        hostClose(view, order);
        view.SetOpenInfo(DialogType.EndDialog, { Actions: createActions(order) });

        view.confirm();
        view.confirm();

        expect(order).toEqual(['close', 'confirm']);
    });

    it('без менеджера Close скрывает окно и затем вызывает действие', () => {
        const view = createView();
        const order: string[] = [];
        view.SetOpenInfo(DialogType.StartDialog, { Actions: createActions(order) });

        view.confirm();

        expect(view.node.active).toBe(false);
        expect(order).toEqual(['confirm']);
    });

    it('выход в меню — такое же одноразовое действие после закрытия', () => {
        const view = createView();
        const order: string[] = [];
        hostClose(view, order);
        view.SetOpenInfo(DialogType.PauseDialog, { Actions: createActions(order) });

        view.onMenuClick();
        view.onMenuClick();

        expect(order).toEqual(['close', 'menu']);
    });

    it('без действий в опциях окно закрывается и ничего не вызывает', () => {
        const view = createView();
        view.SetOpenInfo(DialogType.StartDialog, {});

        view.confirm();

        expect(view.node.active).toBe(false);
    });

    it('запрос закрытия уходит подписчику, окно гаснет только по его решению', () => {
        const view = createView();
        const requests: any[] = [];
        view.node.on(DialogView.CLOSE_REQUEST, (dialog: any, onClosed?: () => void) => {
            requests.push({ dialog, onClosed });
        }, null);

        view.Close();

        expect(requests.length).toBe(1);
        expect(requests[0].dialog).toBe(view);
        expect(view.node.active).toBe(true);
    });
});
