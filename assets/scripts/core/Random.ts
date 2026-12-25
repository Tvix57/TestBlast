import { Seeds } from './Seeds';

// См. docs/architecture/core/determinism.md#IRandom
export interface IRandom {
    Reset(seed: number): void;
    Next(): number;
    NextInt(maxExclusive: number): number;
}

// См. docs/architecture/core/determinism.md#random
export class Random implements IRandom {
    private static readonly MODULUS: number = 2147483647;
    private static readonly MULTIPLIER: number = 48271;

    private _state: number = 1;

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

