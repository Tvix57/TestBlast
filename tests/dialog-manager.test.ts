import { DialogManagerComponent } from '../assets/scripts/game/dialogs/DialogManagerComponent';
import { DialogView } from '../assets/scripts/game/dialogs/DialogView';
import { DialogType } from '../assets/scripts/game/dialogs/IDialogManager';
import { createEventNode } from './helpers';

/** Фейк view в стеке: для паузы менеджеру достаточно `Type`, `Options` и методов удаления. */
function createPauseView(): any {
    return {
        Type: 0,
        Options: { PauseGame: true },
        MarkClosing: () => true,
        StopAnimations: () => undefined,
        node: null
    };
}

function pushView(manager: DialogManagerComponent, view: any): void {
    (manager as any)._dialogStack.push(view);
}

describe('DialogManagerComponent: обработчик паузы снимается только свой', () => {
    it('AddHandler сразу сообщает об уже открытой паузе', () => {
        const manager = new DialogManagerComponent();
        pushView(manager, createPauseView());
        const handler = { OnPauseChanged: jest.fn() };

        manager.AddHandler(handler);

        expect(handler.OnPauseChanged).toHaveBeenCalledWith(true);
    });

    it('RemoveHandler чужого обработчика не снимает остальные', () => {
        const manager = new DialogManagerComponent();
        pushView(manager, createPauseView());
        const first = { OnPauseChanged: jest.fn() };
        const second = { OnPauseChanged: jest.fn() };
        manager.AddHandler(first);
        manager.AddHandler(second);

        manager.RemoveHandler(first);
        manager.CloseAllDialogs();

        expect(second.OnPauseChanged).toHaveBeenCalledWith(false);
        expect(first.OnPauseChanged).toHaveBeenCalledTimes(1);
    });

    it('снятый обработчик больше не получает переходы паузы', () => {
        const manager = new DialogManagerComponent();
        pushView(manager, createPauseView());
        const handler = { OnPauseChanged: jest.fn() };
        manager.AddHandler(handler);
        manager.RemoveHandler(handler);

        manager.CloseAllDialogs();

        expect(handler.OnPauseChanged).toHaveBeenCalledTimes(1);
    });

    it('переход паузы получают все подписчики', () => {
        const manager = new DialogManagerComponent();
        pushView(manager, createPauseView());
        const first = { OnPauseChanged: jest.fn() };
        const second = { OnPauseChanged: jest.fn() };
        manager.AddHandler(first);
        manager.AddHandler(second);

        manager.CloseAllDialogs();

        expect(first.OnPauseChanged).toHaveBeenLastCalledWith(false);
        expect(second.OnPauseChanged).toHaveBeenLastCalledWith(false);
    });

    it('колбэк «после закрытия» вызывается после анимации Hide', () => {
        const manager = new DialogManagerComponent();
        const order: string[] = [];
        const view: any = {
            Type: 0,
            Options: {},
            MarkClosing: () => true,
            StopAnimations: () => undefined,
            Hide: (onHidden: () => void) => {
                order.push('hide');
                onHidden();
            },
            node: null
        };
        pushView(manager, view);

        (manager as any).closeDialogView(view, () => order.push('closed'));

        expect(order).toEqual(['hide', 'closed']);
    });

    it('OpenDialog передаёт виду конфиг анимации окон', () => {
        const manager = new DialogManagerComponent();
        const animation = {
            maskFade: 0.1,
            openDuration: 0.2,
            openEasing: 'openEase',
            closeDuration: 0.3,
            closeEasing: 'closeEase'
        };
        const view: any = {
            Type: DialogType.StartDialog,
            Options: {},
            SetOpenInfo: jest.fn(),
            SetAnimation: jest.fn(),
            Show: jest.fn(),
            node: createEventNode()
        };
        const node: any = { getComponent: () => view, destroy: jest.fn() };
        jest.spyOn(cc as any, 'instantiate').mockReturnValue(node);
        manager.dialogPrefabs = [{} as any];
        manager.node = { addChild: jest.fn() } as any;
        manager.SetAnimation(animation);

        expect(manager.OpenDialog(DialogType.StartDialog)).toBe(true);

        expect(view.SetAnimation).toHaveBeenCalledWith(animation);
        expect(view.node.hasEventListener(DialogView.CLOSE_REQUEST)).toBe(true);
        expect(view.Show).toHaveBeenCalledTimes(1);
        expect(manager.node.addChild).toHaveBeenCalledWith(node);
        (cc as any).instantiate.mockRestore();
    });

    it('запрос закрытия из окна закрывает его силами менеджера', () => {
        const manager = new DialogManagerComponent();
        const order: string[] = [];
        const view: any = {
            Type: DialogType.StartDialog,
            Options: {},
            SetOpenInfo: jest.fn(),
            SetAnimation: jest.fn(),
            Show: jest.fn(),
            MarkClosing: () => true,
            StopAnimations: () => undefined,
            Hide: (onHidden: () => void) => {
                order.push('hide');
                onHidden();
            },
            node: createEventNode({ parent: null, destroy: jest.fn() })
        };
        const node: any = { getComponent: () => view, destroy: jest.fn() };
        jest.spyOn(cc as any, 'instantiate').mockReturnValue(node);
        manager.dialogPrefabs = [{} as any];
        manager.node = { addChild: jest.fn() } as any;

        expect(manager.OpenDialog(DialogType.StartDialog)).toBe(true);
        view.node.emit(DialogView.CLOSE_REQUEST, view);

        expect(order).toEqual(['hide']);
        expect(view.node.hasEventListener(DialogView.CLOSE_REQUEST)).toBe(false);
        expect((manager as any)._dialogStack.length).toBe(0);
        (cc as any).instantiate.mockRestore();
    });
});
