import { BoosterInventory } from '../core/BoosterInventory';
import { BoosterType } from '../core/BoosterRules';
import { IBoosterConfig } from '../core/Config';
import { IBoosterClickHandler } from './events/MatchEvents';

// См. docs/architecture/game/hud.md#IBoostersView
export interface IBoostersView {
    Bind(inventory: BoosterInventory, boosters: IBoosterConfig[]): void;
    AddHandler(handler: IBoosterClickHandler): void;
    RemoveHandler(handler: IBoosterClickHandler): void;
    SetCount(type: BoosterType, count: number): void;
    Select(type: BoosterType): void;
    ClearSelection(): void;
    PlayUnavailable(type: BoosterType): void;
}
