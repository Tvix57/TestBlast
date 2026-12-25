import { IDialogAnimationConfig } from '../../core/Config';
import { GameMode } from '../../core/GameMode';
import { MatchKind } from '../../core/MatchParts';
import { IPauseChangedHandler } from './IPauseChangedHandler';

// См. docs/architecture/game/dialogs.md#IDialogView
export interface IDialogView {
    Show(): void;
    Hide(onHidden?: () => void): void;
}

// См. docs/architecture/game/dialogs.md#DialogType
export enum DialogType {
    StartDialog = 0,
    EndDialog = 1,
    MainMenuDialog = 2,
    PauseDialog = 3
}

// См. docs/architecture/game/dialogs.md#IDialogActions
export interface IDialogActions {
    OnConfirm: () => void;
    OnMenu: () => void;
}

// См. docs/architecture/game/dialogs.md#IDialogOptions
export interface IDialogOptions {
    Actions?: IDialogActions;
    OnSelectMode?: (mode: GameMode, kind: MatchKind) => void;
    PauseGame?: boolean;
    CloseOnBackground?: boolean;
    Configure?: (view: IDialogView) => void;
}

// См. docs/architecture/game/dialogs.md#IDialogManager
export interface IDialogManager {
    OpenDialog(dialogType: DialogType, options?: IDialogOptions): boolean;
    CloseAllDialogs(): void;
    SetAnimation(animation: IDialogAnimationConfig): void;
    AddHandler(handler: IPauseChangedHandler): void;
    RemoveHandler(handler: IPauseChangedHandler): void;
}
