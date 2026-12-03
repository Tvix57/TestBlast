import { IHudAnimationConfig } from '../../core/Config';
import { GameSession } from '../../core/GameSession';
import { HudController } from '../controllers/HudController';
import { TextUtil } from '../dialogs/TextUtil';
import { IHudView } from '../IHudView';
import { AnimationUtil } from '../ui/AnimationUtil';

const { ccclass, property } = cc._decorator;

@ccclass
export class HudView extends cc.Component implements IHudView {
    @property(cc.Label)
    public scoreLabel: cc.Label | null = null;

    @property(cc.Label)
    public movesLabel: cc.Label | null = null;

    @property(cc.Label)
    public timeLabel: cc.Label | null = null;

    @property(cc.Node)
    public movesNode: cc.Node | null = null;

    @property(cc.Node)
    public timerRoot: cc.Node | null = null;

    @property(cc.ProgressBar)
    public timeBar: cc.ProgressBar | null = null;

    private _controller: HudController = null;
    /** Оформление HUD из конфига сессии: такт подписи и всплывающее число очков. */
    private _animation: IHudAnimationConfig = null;
    private _target: number = 0;
    private _score: number = 0;
    private _lastTime: string = '';

    public Bind(session: GameSession): void {
        this.dispose();
        this._animation = session.Config.animation.hud;
        this._controller = new HudController(this, session);
    }

    public SetTarget(target: number): void {
        this._target = target;
        this.refreshScore();
    }

    public SetScore(score: number): void {
        this._score = score;
        this.refreshScore();
    }

    public ShowScoreGain(points: number): void {
        const animation = this._animation;
        if (!animation || !(points > 0) || !this.scoreLabel) {
            return;
        }
        const anchor = this.scoreLabel.node;
        const parent = anchor.parent;
        if (!parent) {
            return;
        }
        const node = new cc.Node('score-gain');
        const label = node.addComponent(cc.Label);
        label.useSystemFont = true;
        label.fontSize = animation.scoreGainFontSize;
        label.lineHeight = animation.scoreGainFontSize;
        label.string = '+' + points;
        node.parent = parent;
        node.setPosition(anchor.x, anchor.y, 0);
        AnimationUtil.Float(node, animation.scoreGainDuration, animation.scoreGainRise);
    }

    public SetMoves(left: number, showLimit: boolean): void {
        if (this.movesNode) {
            this.movesNode.active = showLimit;
        }
        if (showLimit && this.movesLabel) {
            this.movesLabel.string = String(left);
        }
    }

    public SetTime(remainingSeconds: number, limitSeconds: number, showTimer: boolean): void {
        if (this.timerRoot) {
            this.timerRoot.active = showTimer;
        }
        if (!showTimer) {
            return;
        }
        this.refreshTimeLabel(remainingSeconds);
        this.refreshTimeBar(remainingSeconds, limitSeconds);
    }

    public RefreshTime(): void {
        if (this._controller) {
            this._controller.RefreshTime();
        }
    }

    protected onDestroy(): void {
        this.dispose();
    }

    private refreshScore(): void {
        if (!this.scoreLabel) {
            return;
        }
        // Без цели по очкам счёт идёт сам по себе: « / 0» игроку ничего не говорит.
        this.scoreLabel.string = this._target > 0 ? this._score + ' / ' + this._target : String(this._score);
    }

    /** Подпись обновляется по изменению текста: на кадровом такте секунды меняются редко. */
    private refreshTimeLabel(remainingSeconds: number): void {
        if (!this.timeLabel) {
            return;
        }
        const text = TextUtil.MmSs(remainingSeconds);
        if (text !== this._lastTime) {
            this._lastTime = text;
            this.timeLabel.string = text;
        }
    }

    /** Шкала идёт непрерывно: берёт долю остатка от лимита, а не округлённые секунды подписи. */
    private refreshTimeBar(remainingSeconds: number, limitSeconds: number): void {
        if (!this.timeBar) {
            return;
        }
        const share = limitSeconds > 0 ? remainingSeconds / limitSeconds : 0;
        this.timeBar.progress = Math.min(1, Math.max(0, share));
    }

    private dispose(): void {
        if (this._controller) {
            this._controller.Dispose();
            this._controller = null;
        }
    }
}
