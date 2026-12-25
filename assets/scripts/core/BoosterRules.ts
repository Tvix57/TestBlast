import { BoosterType } from './BoosterTypes';
import { IBoosterConfig, IBoosterConfigFile, IEffectConfig, ISuperTileRule } from './Config';
import { SpawnShape } from './SpawnShape';
import { TileType } from './Tile';

export { BoosterTargeting, BoosterType } from './BoosterTypes';
export { SpawnShape } from './SpawnShape';

// См. docs/architecture/core/boosters.md#booster-rules
export class BoosterRules {
    private _byType: Map<BoosterType, IBoosterConfig> = new Map();
    private _effects: Map<string, IEffectConfig> = new Map();

    constructor(private _configFile: IBoosterConfigFile) {
        (this._configFile.boosters || []).forEach((booster) => {
            if (booster && booster.type && !this._byType.has(booster.type)) {
                this._byType.set(booster.type, booster);
            }
        });
        const effects = (this._configFile.superTiles && this._configFile.superTiles.effects) || {};
        Object.keys(effects).forEach((type) => this._effects.set(type, effects[type]));
    }

    public get ConfigFile(): IBoosterConfigFile {
        return this._configFile;
    }

    public GetBoosters(): IBoosterConfig[] {
        return this._configFile.boosters;
    }

    public GetBooster(type: BoosterType): IBoosterConfig {
        return this._byType.get(type) || null;
    }

    public GetSuperEffect(type: TileType): IEffectConfig {
        return this._effects.get(type) || null;
    }

    public GetSpawnTypes(groupSize: number, shape: SpawnShape = SpawnShape.Group): TileType[] {
        const rules = (this._configFile.superTiles && this._configFile.superTiles.spawnRules) || [];
        let matched: TileType[] = [];
        let threshold = 0;
        rules.forEach((rule) => {
            if (!rule || groupSize < rule.minGroupSize || !BoosterRules.matchesShape(rule, shape)) {
                return;
            }
            if (rule.minGroupSize <= threshold) {
                return;
            }
            threshold = rule.minGroupSize;
            matched = rule.types || [];
        });
        return matched.slice();
    }

    public GetMinSpawnSize(shape: SpawnShape = SpawnShape.Group): number {
        const rules = (this._configFile.superTiles && this._configFile.superTiles.spawnRules) || [];
        return rules.reduce((min, rule) => (
            !rule || !BoosterRules.matchesShape(rule, shape) ? min : Math.min(min, rule.minGroupSize)
        ), Infinity);
    }

    private static matchesShape(rule: ISuperTileRule, shape: SpawnShape): boolean {
        return !rule.shape || rule.shape === SpawnShape.Any || rule.shape === shape;
    }
}

