import { BoosterInventory } from '../../core/BoosterInventory';
import { BoosterType } from '../../core/BoosterRules';
import { IBoosterConfig } from '../../core/Config';
import { Dispatcher } from '../../core/Dispatcher';
import { BoostersController } from '../controllers/BoostersController';
import { IBoosterClickHandler } from '../events/MatchEvents';
import { IBoostersView } from '../IBoostersView';
import { NodeUtil } from '../ui/NodeUtil';
import { BoosterButtonView } from './BoosterButtonView';

const { ccclass, property } = cc._decorator;

@ccclass
export class BoostersView extends cc.Component implements IBoostersView {
    @property(cc.Prefab)
    public buttonPrefab: cc.Prefab | null = null;

    @property(cc.Node)
    public boosterLayout: cc.Node | null = null;

    private _buttons: Map<BoosterType, BoosterButtonView> = new Map();
    private _controller: BoostersController | null = null;
    /** Канал кликов: подписки сцены переживают `Bind`, который пересоздаёт кнопки и контроллер. */
    private _clicks: Dispatcher<IBoosterClickHandler> = new Dispatcher<IBoosterClickHandler>();

    public AddHandler(handler: IBoosterClickHandler): void {
        this._clicks.AddObserver(handler);
    }

    public RemoveHandler(handler: IBoosterClickHandler): void {
        this._clicks.RemoveObserver(handler);
    }

    public Bind(inventory: BoosterInventory, boosters: IBoosterConfig[]): void {
        this.dispose();
        this.clearButtons();
        if (!this.buttonPrefab) {
            cc.error('BoostersView: не задан buttonPrefab');
            return;
        }
        const container = this.getContainer();
        boosters.forEach((booster) => {
            const node = cc.instantiate(this.buttonPrefab);
            container.addChild(node);
            const view = node.getComponent(BoosterButtonView);
            if (!view) {
                cc.error('BoostersView: в buttonPrefab нет BoosterButtonView');
                return;
            }
            view.Setup(booster.type);
            view.node.on(BoosterButtonView.CLICK, this.onButtonClick, this);
            this._buttons.set(booster.type, view);
        });
        this._controller = new BoostersController(this, inventory);
    }

    public SetCount(type: BoosterType, count: number): void {
        const view = this._buttons.get(type);
        if (view) {
            view.SetCount(count);
        }
    }

    public Select(type: BoosterType): void {
        this._buttons.forEach((view, key) => {
            view.SetSelected(key === type);
        });
    }

    public ClearSelection(): void {
        this._buttons.forEach((view) => {
            view.SetSelected(false);
        });
    }

    public PlayUnavailable(type: BoosterType): void {
        const view = this._buttons.get(type);
        if (view) {
            view.PlayUnavailable();
        }
    }

    protected onDestroy(): void {
        this.dispose();
    }

    private onButtonClick(type: BoosterType): void {
        this._clicks.Post((handler) => handler.OnBoosterClick(type));
    }

    private clearButtons(): void {
        this._buttons.forEach((view) => {
            if (view) {
                if (view.node && view.node.isValid) {
                    view.node.off(BoosterButtonView.CLICK, this.onButtonClick, this);
                }
                NodeUtil.Destroy(view.node);
            }
        });
        this._buttons.clear();
    }

    private getContainer(): cc.Node {
        return this.boosterLayout ? this.boosterLayout : this.node;
    }

    private dispose(): void {
        if (this._controller) {
            this._controller.Dispose();
            this._controller = null;
        }
    }
}
