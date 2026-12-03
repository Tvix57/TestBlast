/** Подписчик на паузу матча: диалоги сообщают о входе в паузу и выходе из неё. */
export interface IPauseChangedHandler {
    OnPauseChanged(paused: boolean): void;
}
