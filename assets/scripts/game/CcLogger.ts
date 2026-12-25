import { ILogger } from './ILogger';

// См. docs/architecture/game/composition.md#logger
export class CcLogger implements ILogger {
    public Error(message: string): void {
        if (typeof cc !== 'undefined' && cc.error) {
            cc.error(message);
        }
    }
}
