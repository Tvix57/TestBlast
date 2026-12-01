import { Seeds } from './Seeds';

/**
 * Генератор случайных чисел, который получают доска и спавнер супер-тайлов.
 * Один экземпляр на сессию: сид и последовательность живут в объекте, поэтому
 * два матча (или два теста) не влияют друг на друга.
 */
export interface IRandom {
    /** Перезапуск последовательности сидом матча. */
    Reset(seed: number): void;
    /** Следующее число в [0, 1). */
    Next(): number;
    /** Следующее целое в [0, maxExclusive). */
    NextInt(maxExclusive: number): number;
}

/**
 * Детерминированный генератор псевдослучайных чисел — простой линейный конгруэнтный
 * (Lehmer / MINSTD). Сид приходит из паспорта матча, поэтому поле и перемешивания
 * воспроизводимы, а `Math.random()` в логике не используется.
 *
 * Устройство: каждое следующее состояние — это `(состояние * MULTIPLIER) % MODULUS`
 * с параметрами MINSTD, а число в [0, 1) — состояние, делённое на `MODULUS`.
 * Произведение не превышает 2^53, поэтому JavaScript считает его точно: ни битовые
 * операторы, ни `Math.imul` не нужны.
 */
export class Random implements IRandom {
    /** Параметры алгоритма MINSTD: модуль и множитель. */
    private static readonly MODULUS: number = 2147483647;
    private static readonly MULTIPLIER: number = 48271;

    /** Текущее состояние, всегда в [1, MODULUS - 1]; до первого `Reset` равно 1. */
    private _state: number = 1;

    /** Перезапуск последовательности: 0/NaN/∞ в проекте означают «сида нет» и заменяются на 1. */
    public Reset(seed: number): void {
        this._state = Seeds.ForRandom(seed);
    }

    public Next(): number {
        this._state = (this._state * Random.MULTIPLIER) % Random.MODULUS;
        return this._state / Random.MODULUS;
    }

    public NextInt(maxExclusive: number): number {
        if (maxExclusive <= 0) {
            return 0;
        }
        return Math.floor(this.Next() * maxExclusive);
    }
}

