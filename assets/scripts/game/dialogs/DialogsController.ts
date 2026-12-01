import { GameMode } from '../../core/GameMode';
import { GameSession } from '../../core/GameSession';
import { GAME_MODE_OPTIONS, GameModeOptions } from './GameModeOptions';
import { EndDialogView, IEndDialogData } from './EndDialogView';
import { DialogType, IDialogManager, IDialogOptions } from './IDialogManager';
import { MainMenuDialogView } from './MainMenuDialogView';
import { PauseDialogView } from './PauseDialogView';
import { StartDialogView } from './StartDialogView';
import { TextUtil } from './TextUtil';

const START_BUTTON = 'ИГРАТЬ';
const MENU_BUTTON = 'В ГЛАВНОЕ МЕНЮ';
const PAUSE_TITLE = 'ПАУЗА';
const PAUSE_HINT = 'Матч приостановлен.';
const RESUME_BUTTON = 'ПРОДОЛЖИТЬ';

type IDialogCallOptions = Omit<IDialogOptions, 'Configure'>;

export class DialogsController {
    constructor(
        private _dialogs: IDialogManager,
        private _getSession: () => GameSession
    ) {}

    public OpenMainMenuDialog(onSelect: (mode: GameMode) => void, options: IDialogCallOptions = {}): boolean {
        return this._dialogs.OpenDialog(DialogType.MainMenuDialog, {
            ...options,
            PauseGame: true,
            CloseOnBackground: false,
            Configure: (view) => {
                const dialog = view as MainMenuDialogView;
                dialog.SetTexts(
                    TextUtil.BuildModeHint(GAME_MODE_OPTIONS),
                    this.resolveModeTitle(GameMode.Blast),
                    this.resolveModeTitle(GameMode.Match3)
                );
                dialog.SetModeEnabled(GameMode.Blast, GameModeOptions.IsAvailable(GameMode.Blast));
                dialog.SetModeEnabled(GameMode.Match3, GameModeOptions.IsAvailable(GameMode.Match3));
                dialog.SetOnMode(onSelect);
            }
        });
    }

    public OpenStartDialog(
        mode: GameMode,
        onPlay: () => void,
        onMenu: () => void,
        options: IDialogCallOptions = {}
    ): boolean {
        return this._dialogs.OpenDialog(DialogType.StartDialog, {
            ...options,
            Configure: (view) => {
                const dialog = view as StartDialogView;
                dialog.SetTexts(this.resolveModeTitle(mode), this.buildRulesText(mode), START_BUTTON);
                dialog.SetOnConfirm(onPlay);
                dialog.SetOnMenu(onMenu);
            }
        });
    }

    public OpenPauseDialog(
        onResume: () => void,
        onMenu: () => void,
        options: IDialogCallOptions = {}
    ): boolean {
        return this._dialogs.OpenDialog(DialogType.PauseDialog, {
            ...options,
            PauseGame: true,
            CloseOnBackground: false,
            Configure: (view) => {
                const dialog = view as PauseDialogView;
                dialog.SetTexts(PAUSE_TITLE, PAUSE_HINT, RESUME_BUTTON, MENU_BUTTON);
                dialog.SetOnConfirm(onResume);
                dialog.SetOnMenu(onMenu);
            }
        });
    }

    public OpenEndDialog(
        data: IEndDialogData,
        onRestart: () => void,
        onMenu: () => void,
        options: IDialogCallOptions = {}
    ): boolean {
        return this._dialogs.OpenDialog(DialogType.EndDialog, {
            ...options,
            Configure: (view) => {
                const dialog = view as EndDialogView;
                dialog.SetResult(data);
                dialog.SetOnConfirm(onRestart);
                dialog.SetOnMenu(onMenu);
            }
        });
    }

    public SetPauseHandler(handler: (paused: boolean) => void): void {
        this._dialogs.SetPauseHandler(handler);
    }

    public ClearPauseHandler(handler: (paused: boolean) => void): void {
        this._dialogs.ClearPauseHandler(handler);
    }

    private buildRulesText(mode: GameMode): string {
        const session = this._getSession();
        return session ? TextUtil.BuildRules(session, mode) : '';
    }

    private resolveModeTitle(mode: GameMode): string {
        const option = GameModeOptions.Find(mode);
        return option ? option.Title : 'ИГРА';
    }
}
