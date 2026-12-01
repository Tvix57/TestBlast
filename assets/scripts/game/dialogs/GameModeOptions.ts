import { GameMode } from '../../core/GameMode';

/** Пункт главного меню: отображение режима, не правила игры. */
export interface IGameModeOption {
    Mode: GameMode;
    Title: string;
    Description: string;
    Available: boolean;
}

export const GAME_MODE_OPTIONS: IGameModeOption[] = [
    {
        Mode: GameMode.Blast,
        Title: 'ВЗРЫВ ТАЙЛОВ',
        Description: 'Кликайте по группам из 3+ тайлов одного цвета.',
        Available: true
    },
    {
        Mode: GameMode.Match3,
        Title: 'МАТЧ-3',
        Description: 'Свайпайте соседние тайлы и собирайте линии из 3+ тайлов. Скоро!',
        Available: false
    }
];

export class GameModeOptions {
    public static Find(mode: GameMode): IGameModeOption | null {
        for (let index = 0; index < GAME_MODE_OPTIONS.length; index++) {
            if (GAME_MODE_OPTIONS[index].Mode === mode) {
                return GAME_MODE_OPTIONS[index];
            }
        }
        return null;
    }

    public static IsAvailable(mode: GameMode): boolean {
        const option = GameModeOptions.Find(mode);
        return !!option && option.Available;
    }
}
