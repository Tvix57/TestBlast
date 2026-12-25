// См. docs/architecture/game/dialogs.md#IPauseChangedHandler
export interface IPauseChangedHandler {
    OnPauseChanged(paused: boolean): void;
}
