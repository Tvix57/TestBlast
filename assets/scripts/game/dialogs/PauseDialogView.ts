import { DialogView } from './DialogView';

const { ccclass, property } = cc._decorator;

/** Пауза матча: продолжить игру или выйти в главное меню. */
@ccclass
export class PauseDialogView extends DialogView {
    @property(cc.Label)
    public titleLabel: cc.Label = null;

    @property(cc.Label)
    public hintLabel: cc.Label = null;

    @property(cc.Label)
    public resumeLabel: cc.Label = null;

    @property(cc.Button)
    public resumeButton: cc.Button = null;

    @property(cc.Label)
    public menuLabel: cc.Label = null;

    @property(cc.Button)
    public menuButton: cc.Button = null;

    protected onLoad(): void {
        super.onLoad();
        this.BindConfirmButton(this.resumeButton);
        this.BindMenuButton(this.menuButton);
    }

    public SetTexts(title: string, hint: string, resumeTitle: string, menuTitle: string): void {
        if (this.titleLabel) {
            this.titleLabel.string = title;
        }
        if (this.hintLabel) {
            this.hintLabel.string = hint;
        }
        if (this.resumeLabel) {
            this.resumeLabel.string = resumeTitle;
        }
        if (this.menuLabel) {
            this.menuLabel.string = menuTitle;
        }
    }
}
