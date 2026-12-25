import { GameResult } from '../../core/GameResult';
import { DialogView } from './DialogView';
import { TextUtil } from './TextUtil';

const { ccclass, property } = cc._decorator;

// См. docs/architecture/game/dialogs.md#IEndDialogData
export interface IEndDialogData {
    Result: GameResult;
    Score: number;
    Target: number;
    MovesLeft: number;
    MovesLimit: number;
    TimeLeft?: number;
    TimeLimit?: number;
}

@ccclass
// См. docs/architecture/game/dialogs.md#dialog-views
export class EndDialogView extends DialogView {
    @property(cc.Label)
    public titleLabel: cc.Label = null;

    @property(cc.Label)
    public scoreLabel: cc.Label = null;

    @property(cc.Label)
    public detailLabel: cc.Label = null;

    @property(cc.Label)
    public restartLabel: cc.Label = null;

    @property(cc.Button)
    public restartButton: cc.Button = null;

    @property(cc.Label)
    public menuLabel: cc.Label = null;

    @property(cc.Button)
    public menuButton: cc.Button = null;

    protected onLoad(): void {
        super.onLoad();
        this.BindConfirmButton(this.restartButton);
        this.BindMenuButton(this.menuButton);
    }

    public SetButtons(restartTitle: string, menuTitle: string): void {
        if (this.restartLabel) {
            this.restartLabel.string = restartTitle;
        }
        if (this.menuLabel) {
            this.menuLabel.string = menuTitle;
        }
    }

    public SetResult(data: IEndDialogData): void {
        if (this.titleLabel) {
            this.titleLabel.string = data.Result === GameResult.Win ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ';
        }
        if (this.scoreLabel) {
            this.scoreLabel.string = 'Очки: ' + data.Score + ' / ' + data.Target;
        }
        if (this.detailLabel) {
            this.detailLabel.string = this.buildDetail(data);
        }
    }

    private buildDetail(data: IEndDialogData): string {
        const parts: string[] = [];
        parts.push(data.MovesLimit > 0
            ? 'Осталось ходов: ' + data.MovesLeft
            : 'Ходы не ограничены');
        if ((data.TimeLimit || 0) > 0 && data.TimeLeft !== undefined) {
            parts.push('Время: ' + TextUtil.MmSs(data.TimeLeft));
        }
        return parts.join(' · ');
    }
}
