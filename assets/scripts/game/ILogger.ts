// См. docs/architecture/game/composition.md#ILogger
export interface ILogger {
    Error(message: string): void;
}
