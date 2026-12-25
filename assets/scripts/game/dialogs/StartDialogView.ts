import { DialogView } from './DialogView';

const { ccclass, property } = cc._decorator;

@ccclass
// См. docs/architecture/game/dialogs.md#dialog-views
export class StartDialogView extends DialogView {
    @property(cc.Label)
    public titleLabel: cc.Label = null;

    @property(cc.Label)
    public rulesLabel: cc.Label = null;

    @property(cc.Label)
    public playLabel: cc.Label = null;

    @property(cc.Button)
    public playButton: cc.Button = null;

    @property(cc.Label)
    public menuLabel: cc.Label = null;

    @property(cc.Button)
    public menuButton: cc.Button = null;

    protected onLoad(): void {
        super.onLoad();
        this.BindConfirmButton(this.playButton);
        this.BindMenuButton(this.menuButton);
    }

    public SetTexts(title: string, rules: string, buttonTitle: string, menuTitle: string): void {
        if (this.titleLabel) {
            this.titleLabel.string = title;
        }
        if (this.rulesLabel) {
            this.rulesLabel.string = rules;
        }
        if (this.playLabel) {
            this.playLabel.string = buttonTitle;
        }
        if (this.menuLabel) {
            this.menuLabel.string = menuTitle;
        }
    }
}
