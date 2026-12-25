import { GameMode } from '../../core/GameMode';
import { MatchKind } from '../../core/MatchParts';
import { ISessionHolder } from '../ISessionHolder';
import { GAME_MODE_OPTIONS, GameModeOptions } from './GameModeOptions';
import { EndDialogView, IEndDialogData } from './EndDialogView';
import { DialogType, IDialogActions, IDialogManager, IDialogOptions } from './IDialogManager';
import { IPauseChangedHandler } from './IPauseChangedHandler';
import { MainMenuDialogView } from './MainMenuDialogView';
import { MATCH_KIND_OPTIONS, MatchKindOptions } from './MatchKindOptions';
import { PauseDialogView } from './PauseDialogView';
import { StartDialogView } from './StartDialogView';
import { TextUtil } from './TextUtil';

const START_BUTTON = 'ИГРАТЬ';
const MENU_BUTTON = 'В ГЛАВНОЕ МЕНЮ';
const RESTART_BUTTON = 'ЗАНОВО';
const PAUSE_TITLE = 'ПАУЗА';
const PAUSE_HINT = 'Матч приостановлен.';
const RESUME_BUTTON = 'ПРОДОЛЖИТЬ';

type IDialogCallOptions = Omit<IDialogOptions, 'Configure' | 'Actions' | 'OnSelectMode'>;

// См. docs/architecture/game/dialogs.md#dialogs-controller
export class DialogsController {
    constructor(
        private _dialogs: IDialogManager,
        private _holder: ISessionHolder
    ) {}

    public OpenMainMenuDialog(
        onSelect: (mode: GameMode, kind: MatchKind) => void,
        kind: MatchKind = MatchKind.Config,
        options: IDialogCallOptions = {}
    ): boolean {
        return this._dialogs.OpenDialog(DialogType.MainMenuDialog, {
            ...options,
            PauseGame: true,
            CloseOnBackground: false,
            OnSelectMode: onSelect,
            Configure: (view) => {
                const dialog = view as MainMenuDialogView;
                dialog.SetTexts(
                    TextUtil.BuildModeHint(GAME_MODE_OPTIONS) + '\n' + TextUtil.BuildKindHint(MATCH_KIND_OPTIONS),
                    MatchKindOptions.Title(MatchKind.Endless)
                );
                GAME_MODE_OPTIONS.forEach((option) => {
                    dialog.SetModeTitle(option.Mode, option.Title);
                    dialog.SetModeEnabled(option.Mode, GameModeOptions.IsAvailable(option.Mode));
                });
                dialog.SetMatchKind(kind);
            }
        });
    }

    public OpenStartDialog(
        mode: GameMode,
        actions: IDialogActions,
        options: IDialogCallOptions = {}
    ): boolean {
        return this._dialogs.OpenDialog(DialogType.StartDialog, {
            ...options,
            Actions: actions,
            Configure: (view) => {
                const dialog = view as StartDialogView;
                dialog.SetTexts(GameModeOptions.Title(mode), this.buildRulesText(mode), START_BUTTON, MENU_BUTTON);
            }
        });
    }

    public OpenPauseDialog(actions: IDialogActions, options: IDialogCallOptions = {}): boolean {
        return this._dialogs.OpenDialog(DialogType.PauseDialog, {
            ...options,
            PauseGame: true,
            CloseOnBackground: false,
            Actions: actions,
            Configure: (view) => {
                const dialog = view as PauseDialogView;
                dialog.SetTexts(PAUSE_TITLE, PAUSE_HINT, RESUME_BUTTON, MENU_BUTTON);
            }
        });
    }

    public OpenEndDialog(
        data: IEndDialogData,
        actions: IDialogActions,
        options: IDialogCallOptions = {}
    ): boolean {
        return this._dialogs.OpenDialog(DialogType.EndDialog, {
            ...options,
            Actions: actions,
            Configure: (view) => {
                const dialog = view as EndDialogView;
                dialog.SetButtons(RESTART_BUTTON, MENU_BUTTON);
                dialog.SetResult(data);
            }
        });
    }

    public AddHandler(handler: IPauseChangedHandler): void {
        this._dialogs.AddHandler(handler);
    }

    public RemoveHandler(handler: IPauseChangedHandler): void {
        this._dialogs.RemoveHandler(handler);
    }

    private buildRulesText(mode: GameMode): string {
        const session = this._holder.Session;
        return session ? TextUtil.BuildRules(session, mode) : '';
    }
}
