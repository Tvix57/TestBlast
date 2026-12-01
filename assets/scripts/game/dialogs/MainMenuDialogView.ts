import { GameMode } from '../../core/GameMode';
import { DialogView } from './DialogView';

const { ccclass, property } = cc._decorator;

/** Главное меню: ловит выбор режима и показывает решение контроллера, своих проверок не делает. */
@ccclass
export class MainMenuDialogView extends DialogView {
    @property(cc.Label)
    public titleLabel: cc.Label = null;

    @property(cc.Label)
    public hintLabel: cc.Label = null;

    @property(cc.Button)
    public blastButton: cc.Button = null;

    @property(cc.Label)
    public blastLabel: cc.Label = null;

    @property(cc.Button)
    public match3Button: cc.Button = null;

    @property(cc.Label)
    public match3Label: cc.Label = null;

    private _onMode: ((mode: GameMode) => void) | null = null;

    protected onLoad(): void {
        super.onLoad();
        if (this.blastButton && this.blastButton.node) {
            this.blastButton.node.on('click', this.onBlastClick, this);
        }
        if (this.match3Button && this.match3Button.node) {
            this.match3Button.node.on('click', this.onMatch3Click, this);
        }
    }

    protected onDestroy(): void {
        super.onDestroy();
        if (this.blastButton && this.blastButton.node && this.blastButton.node.isValid) {
            this.blastButton.node.off('click', this.onBlastClick, this);
        }
        if (this.match3Button && this.match3Button.node && this.match3Button.node.isValid) {
            this.match3Button.node.off('click', this.onMatch3Click, this);
        }
    }

    public SetTexts(hint: string, blastTitle: string, match3Title: string): void {
        this.setText(this.hintLabel, hint);
        this.setText(this.blastLabel, blastTitle);
        this.setText(this.match3Label, match3Title);
    }

    public SetModeEnabled(mode: GameMode, enabled: boolean): void {
        if (mode === GameMode.Blast) {
            this.applyEnabled(this.blastButton, this.blastLabel, enabled);
        } else if (mode === GameMode.Match3) {
            this.applyEnabled(this.match3Button, this.match3Label, enabled);
        }
    }

    public SetOnMode(callback: ((mode: GameMode) => void) | null): void {
        this._onMode = callback;
    }

    /** Клик по кнопке режима — единственное решение вида: какой `GameMode` запросить. */
    protected onBlastClick(): void {
        this.selectMode(GameMode.Blast);
    }

    protected onMatch3Click(): void {
        this.selectMode(GameMode.Match3);
    }

    private selectMode(mode: GameMode): void {
        this.runAction(() => {
            if (this._onMode) {
                this._onMode(mode);
            }
        });
    }

    private applyEnabled(button: cc.Button, label: cc.Label, enabled: boolean): void {
        if (button) {
            button.interactable = enabled;
        }
        if (label && label.node) {
            label.node.opacity = enabled ? 255 : 120;
        }
    }

    private setText(label: cc.Label, text: string): void {
        if (label) {
            label.string = text;
        }
    }
}
