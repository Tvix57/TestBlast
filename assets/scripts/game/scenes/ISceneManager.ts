// См. docs/architecture/game/tile-and-ui.md#SceneType
export enum SceneType {
    MainScene = 0
}

// См. docs/architecture/game/tile-and-ui.md#SCENE_LAYOUTS
export const SCENE_LAYOUTS: { [type: number]: number } = {
    [SceneType.MainScene]: 1
};

// См. docs/architecture/game/tile-and-ui.md#scene-manager
export class SceneLayouts {
    public static Default(sceneType: SceneType): number {
        const layout = SCENE_LAYOUTS[sceneType];
        return typeof layout === 'number' ? layout : 1;
    }
}

// См. docs/architecture/game/tile-and-ui.md#ISceneManager
export interface ISceneManager {
    OpenScene(sceneType: SceneType, layout: number): cc.Node;
    CloseScene(): boolean;
    CloseAllScenes(): void;
    GetCurrentSceneType(): SceneType;
    GetCurrentSceneNode(): cc.Node;
}
