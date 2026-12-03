import { ILogger } from './ILogger';

/** Логгер сцены: единственное место в `game/`, где отчёт об ошибке уходит в движок. */
export class CcLogger implements ILogger {
    public Error(message: string): void {
        if (typeof cc !== 'undefined' && cc.error) {
            cc.error(message);
        }
    }
}
