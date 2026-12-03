/** Порт отчёта об ошибке: `game/` не знает, куда он уходит — в движок, консоль или тестовый фейк. */
export interface ILogger {
    Error(message: string): void;
}
