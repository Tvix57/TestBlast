import { GameMode } from '../../core/GameMode';
import { MatchKind } from '../../core/MatchParts';
import { DialogView } from './DialogView';

const { ccclass, property } = cc._decorator;

// См. docs/architecture/game/dialogs.md#IModeWidgets
interface IModeWidgets {
    Mode: GameMode;
    Button: cc.Button;
    Label: cc.Label;
}

@ccclass
// См. docs/architecture/game/dialogs.md#dialog-views
export class MainMenuDialogView extends DialogView {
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

    @property(cc.Toggle)
    public endlessToggle: cc.Toggle = null;

    @property(cc.Label)
    public endlessLabel: cc.Label = null;

    private _matchKind: MatchKind = MatchKind.Config;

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

    public SetTexts(hint: string, kindTitle: string): void {
        this.setText(this.hintLabel, hint);
        this.setText(this.endlessLabel, kindTitle);
    }

    public SetModeTitle(mode: GameMode, title: string): void {
        const widgets = this.findWidgets(mode);
        if (widgets) {
            this.setText(widgets.Label, title);
        }
    }

    public SetModeEnabled(mode: GameMode, enabled: boolean): void {
        const widgets = this.findWidgets(mode);
        if (widgets) {
            this.applyEnabled(widgets.Button, widgets.Label, enabled);
        }
    }

    public SetMatchKind(kind: MatchKind): void {
        this._matchKind = kind;
        if (this.endlessToggle) {
            this.endlessToggle.isChecked = kind === MatchKind.Endless;
        }
    }

    protected onBlastClick(): void {
        this.selectMode(GameMode.Blast);
    }

    protected onMatch3Click(): void {
        this.selectMode(GameMode.Match3);
    }

    private selectMode(mode: GameMode): void {
        const onSelect = this.Options.OnSelectMode;
        const kind = this.currentMatchKind();
        this.runAction(onSelect ? () => onSelect(mode, kind) : null);
    }

    private currentMatchKind(): MatchKind {
        if (!this.endlessToggle) {
            return this._matchKind;
        }
        return this.endlessToggle.isChecked ? MatchKind.Endless : MatchKind.Config;
    }

    private findWidgets(mode: GameMode): IModeWidgets | null {
        const widgets = this.modeWidgets();
        for (let index = 0; index < widgets.length; index++) {
            if (widgets[index].Mode === mode) {
                return widgets[index];
            }
        }
        return null;
    }

    private modeWidgets(): IModeWidgets[] {
        return [
            { Mode: GameMode.Blast, Button: this.blastButton, Label: this.blastLabel },
            { Mode: GameMode.Match3, Button: this.match3Button, Label: this.match3Label }
        ];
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
