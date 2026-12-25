import { IRefillStep, ITurnStep } from '../../../core/turn/TurnResult';
import { IStepScene, ITurnStepPresenter } from './ITurnStepPresenter';

// См. docs/architecture/game/turn-presentation.md#step-presenters
export class RefillStepPresenter implements ITurnStepPresenter {
    public async Present(step: ITurnStep, scene: IStepScene): Promise<void> {
        const animation = scene.Animation.tiles;
        const spawns: Promise<void>[] = [];
        (step as IRefillStep).Spawns.forEach((spawn) => {
            const view = scene.Tiles.Spawn(spawn.Tile, spawn.Cell, spawn.FromRow);
            if (!view) {
                return;
            }
            const target = scene.Tiles.Position(spawn.Cell.Row, spawn.Cell.Col);
            spawns.push(view.PlaySpawnFall(target.x, target.y, animation.spawnDuration, 0, animation.spawnEasing));
        });
        await Promise.all(spawns);
    }
}
