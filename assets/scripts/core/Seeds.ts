// См. docs/architecture/core/determinism.md#seeds
export class Seeds {
    private static readonly STATE_RANGE: number = 2147483646;

    public static ForRandom(seed: number): number {
        const value = Math.floor(Math.abs(seed));
        return isFinite(value) ? 1 + (value % Seeds.STATE_RANGE) : 1;
    }

    public static ForBase(seed: number): number {
        const value = Math.floor(Math.abs(seed));
        return isFinite(value) && value > 0 ? value : Seeds.Random();
    }

    public static ForLevel(base: number, level: number, variant: number, variantsPerLevel: number): number {
        const levelNumber = Math.max(1, Math.floor(level) || 1);
        const variantNumber = isFinite(variant) ? Math.max(0, Math.floor(variant) || 0) : 0;
        return Seeds.ForRandom(base) + levelNumber * variantsPerLevel + variantNumber % variantsPerLevel;
    }

    public static Random(): number {
        return Math.floor(Date.now() * Math.random()) + 1;
    }
}
