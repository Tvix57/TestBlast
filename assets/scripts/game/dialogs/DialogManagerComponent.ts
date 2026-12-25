import { IDialogAnimationConfig } from '../../core/Config';
import { DialogType, IDialogManager, IDialogOptions } from './IDialogManager';
import { DialogView } from './DialogView';
import { Dispatcher } from '../../core/Dispatcher';
import { IPauseChangedHandler } from './IPauseChangedHandler';
import { NodeUtil } from '../ui/NodeUtil';

const { ccclass, property } = cc._decorator;

@ccclass
// См. docs/architecture/game/dialogs.md#dialog-manager-component
export class DialogManagerComponent extends cc.Component implements IDialogManager {
    @property({ type: [cc.Prefab], visible: true })
    public dialogPrefabs!: cc.Prefab[];

    private _dialogStack: DialogView[] = [];
    private _pauseHandlers: Dispatcher<IPauseChangedHandler> = new Dispatcher<IPauseChangedHandler>();
    private _animation: IDialogAnimationConfig = null;

    protected onDestroy(): void {
        this.CloseAllDialogs();
        this._pauseHandlers.RemoveAll();
    }

    public OpenDialog(dialogType: DialogType, options: IDialogOptions = {}): boolean {
        const prefab = this.dialogPrefabs ? this.dialogPrefabs[dialogType] : null;
        if (!prefab || this.isOpen(dialogType)) {
            return false;
        }

        const node = cc.instantiate(prefab);
        const view = node.getComponent(DialogView);
        if (!view) {
            node.destroy();
            return false;
        }

        view.SetOpenInfo(dialogType, options);
        view.SetAnimation(this._animation);
        view.node.on(DialogView.CLOSE_REQUEST, this.onCloseRequest, this);
        try {
            if (options.Configure) {
                options.Configure(view);
            }
        } catch (error) {
            node.destroy();
            throw error;
        }
        this.node.addChild(node);

        const wasPaused = this.isPaused();
        this._dialogStack.push(view);
        view.Show();
        this.syncPause(wasPaused);
        return true;
    }

    public CloseAllDialogs(): void {
        const views = this._dialogStack.slice();
        if (views.length === 0) {
            return;
        }
        const wasPaused = this.isPaused();
        this._dialogStack.length = 0;
        views.forEach((view) => {
            view.MarkClosing();
            this.destroyView(view);
        });
        this.syncPause(wasPaused);
    }

    public SetAnimation(animation: IDialogAnimationConfig): void {
        this._animation = animation;
    }

    public AddHandler(handler: IPauseChangedHandler): void {
        this._pauseHandlers.AddObserver(handler);
        if (this.isPaused()) {
            handler.OnPauseChanged(true);
        }
    }

    public RemoveHandler(handler: IPauseChangedHandler): void {
        this._pauseHandlers.RemoveObserver(handler);
    }

    private onCloseRequest(view: DialogView, onClosed?: () => void): void {
        this.closeDialogView(view, onClosed);
    }

    private closeDialogView(view: DialogView, onClosed?: () => void): boolean {
        if (!view || this._dialogStack.indexOf(view) < 0 || !view.MarkClosing()) {
            return false;
        }
        view.Hide(() => {
            this.finishClose(view);
            if (onClosed) {
                onClosed();
            }
        });
        return true;
    }

    private finishClose(view: DialogView): void {
        const index = this._dialogStack.indexOf(view);
        if (index < 0) {
            return;
        }
        const wasPaused = this.isPaused();
        this._dialogStack.splice(index, 1);
        this.destroyView(view);
        this.syncPause(wasPaused);
    }

    private isOpen(dialogType: DialogType): boolean {
        return this._dialogStack.some((view) => view.Type === dialogType);
    }

    private isPaused(): boolean {
        return this._dialogStack.some((view) => view.Options.PauseGame === true);
    }

    private syncPause(wasPaused: boolean): void {
        const paused = this.isPaused();
        if (paused !== wasPaused) {
            this._pauseHandlers.Post((handler) => handler.OnPauseChanged(paused));
        }
    }

    private destroyView(view: DialogView): void {
        view.StopAnimations();
        if (view.node && view.node.isValid) {
            view.node.off(DialogView.CLOSE_REQUEST, this.onCloseRequest, this);
        }
        NodeUtil.Destroy(view.node);
    }
}
