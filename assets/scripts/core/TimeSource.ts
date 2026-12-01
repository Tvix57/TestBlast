/**
 * Источник текущего времени для ядра: миллисекунды.
 *
 * Ядро не обращается к `Date.now()` напрямую — зависимость приходит объектом
 * в конструктор, поэтому в игре работают системные часы, а в тестах управляемые.
 */
export interface ITimeSource {
    /** Текущее время в миллисекундах. */
    Now(): number;
}

/** Системные часы: реальное время процесса. */
export class SystemTimeSource implements ITimeSource {
    public Now(): number {
        return Date.now();
    }
}
