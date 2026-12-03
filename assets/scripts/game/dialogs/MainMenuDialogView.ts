import { GameMode } from '../../core/GameMode';
import { MatchKind } from '../../core/MatchParts';
import { DialogView } from './DialogView';

const { ccclass, property } = cc._decorator;

/** Связка «режим — виджеты пункта»: перечисление вёрстки префаба, а не правило режима. */
interface IModeWidgets {
    Mode: GameMode;
    Button: cc.Button;
    Label: cc.Label;
}

/** Главное меню: ловит выбор режима и показывает решение контроллера, своих проверок не делает. */
@ccclass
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

    /** Чекбокс вида матча: вид лишь показывает флаг, выбранное значение читает контроллер. */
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

    /** Заголовок пункта меню: текст приходит из каталога, вид только раскладывает его по виджетам. */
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

    /** Флаг вида матча: значение приходит от контроллера, своего решения вид не принимает. */
    public SetMatchKind(kind: MatchKind): void {
        this._matchKind = kind;
        if (this.endlessToggle) {
            this.endlessToggle.isChecked = kind === MatchKind.Endless;
        }
    }

    /** Клик по кнопке режима — единственное решение вида: какой `GameMode` запросить. */
    protected onBlastClick(): void {
        this.selectMode(GameMode.Blast);
    }

    protected onMatch3Click(): void {
        this.selectMode(GameMode.Match3);
    }

    /** Действие выбора режима приезжает с опциями окна, своего поля-колбэка вид не хранит. */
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

    /** Виджеты пункта по режиму: сопоставление вёрстки, режимы оно не перечисляет по правилам. */
    private findWidgets(mode: GameMode): IModeWidgets | null {
        const widgets = this.modeWidgets();
        for (let index = 0; index < widgets.length; index++) {
            if (widgets[index].Mode === mode) {
                return widgets[index];
            }
        }
        return null;
    }

    /** Пары «режим — виджеты» из `@property`: карта строится по факту, порядок вызовов не важен. */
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
