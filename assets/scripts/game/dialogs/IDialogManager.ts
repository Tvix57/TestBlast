import { IDialogAnimationConfig } from '../../core/Config';
import { GameMode } from '../../core/GameMode';
import { MatchKind } from '../../core/MatchParts';
import { IPauseChangedHandler } from './IPauseChangedHandler';

export interface IDialogView {
    Show(): void;
    Hide(onHidden?: () => void): void;
}

/** Индексы должны совпадать с порядком префабов в `DialogManagerComponent.dialogPrefabs`. */
export enum DialogType {
    StartDialog = 0,
    EndDialog = 1,
    MainMenuDialog = 2,
    PauseDialog = 3
}

/** Действия окна: подтвердить и уйти в главное меню. */
export interface IDialogActions {
    OnConfirm: () => void;
    OnMenu: () => void;
}

export interface IDialogOptions {
    /** Действия окна: вид лишь передаёт нажатие кнопки, решение принимает контроллер. */
    Actions?: IDialogActions;
    /** Выбор режима в главном меню: единственное действие этого окна. */
    OnSelectMode?: (mode: GameMode, kind: MatchKind) => void;
    PauseGame?: boolean;
    CloseOnBackground?: boolean;
    Configure?: (view: IDialogView) => void;
}

export interface IDialogManager {
    OpenDialog(dialogType: DialogType, options?: IDialogOptions): boolean;
    CloseAllDialogs(): void;
    /** Длительности и кривые окон: менеджер получает их из конфига один раз при инициализации. */
    SetAnimation(animation: IDialogAnimationConfig): void;
    /** Подписка на переходы паузы: менеджер сам сообщает о входе и выходе из неё. */
    AddHandler(handler: IPauseChangedHandler): void;
    RemoveHandler(handler: IPauseChangedHandler): void;
}
