import { BoosterType } from '../../core/BoosterRules';
import { AnimationUtil } from '../ui/AnimationUtil';

const { ccclass, property } = cc._decorator;

@ccclass
export class BoosterButtonView extends cc.Component {
    /** Клик по кнопке бустера: тип приезжает событием, панель решает, что с ним делать. */
    public static readonly CLICK: string = 'booster-button-click';

    @property(cc.Sprite)
    public icon: cc.Sprite = null;

    @property(cc.Label)
    public countLabel: cc.Label = null;

    @property(cc.SpriteFrame)
    public bombIcon: cc.SpriteFrame = null;

    @property(cc.SpriteFrame)
    public teleportIcon: cc.SpriteFrame = null;

    private _type: BoosterType | null = null;

    public Setup(type: BoosterType): void {
        this._type = type;
        if (this.icon) {
            const frame = this.resolveIcon(type);
            if (frame) {
                this.icon.spriteFrame = frame;
            }
        }
        this.SetSelected(false);
        this.node.on(cc.Node.EventType.TOUCH_END, this.onTouchEnd, this);
    }

    public SetCount(count: number): void {
        if (this.countLabel) {
            this.countLabel.string = String(count);
        }
        this.node.opacity = count > 0 ? 255 : 130;
    }

    public SetSelected(selected: boolean): void {
        AnimationUtil.Select(this.node, selected);
    }

    public PlayUnavailable(): void {
        AnimationUtil.PlayShake(this.node, 8, 0.18);
    }

    protected onDestroy(): void {
        this.node.off(cc.Node.EventType.TOUCH_END, this.onTouchEnd, this);
    }

    private resolveIcon(type: BoosterType): cc.SpriteFrame {
        if (type === BoosterType.Bomb) {
            return this.bombIcon;
        }
        if (type === BoosterType.Teleport) {
            return this.teleportIcon;
        }
        return null;
    }

    private onTouchEnd(): void {
        if (this._type === null) {
            return;
        }
        this.node.emit(BoosterButtonView.CLICK, this._type);
    }
}
