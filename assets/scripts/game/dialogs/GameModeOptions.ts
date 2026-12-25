import { GameMode } from '../../core/GameMode';
import { GameSession } from '../../core/GameSession';
import { SpawnShape } from '../../core/SpawnShape';

// См. docs/architecture/game/dialogs.md#IModeRulesText
export interface IModeRulesText {
    Build(game: GameSession): string[];
}

// См. docs/architecture/game/dialogs.md#dialogs
export class BlastRulesText implements IModeRulesText {
    public Build(game: GameSession): string[] {
        const lines: string[] = [];
        lines.push('Жмите на группу из ' + game.Config.board.minGroupSize + '+ тайлов одного цвета.');

        const minSuper = game.Rules.GetMinSpawnSize();
        if (isFinite(minSuper)) {
            lines.push('Группа ' + minSuper + '+ оставляет супер-тайл.');
        }
        return lines;
    }
}

// См. docs/architecture/game/dialogs.md#dialogs
export class Match3RulesText implements IModeRulesText {
    public Build(game: GameSession): string[] {
        const lines: string[] = [];
        lines.push('Свайпайте соседние тайлы, чтобы поменять их местами.');
        lines.push('То же самое можно сделать двумя кликами: выберите тайл, затем его соседа.');
        lines.push('Собирайте линии из ' + game.Config.board.minGroupSize + '+ тайлов одного цвета.');

        const minLine = game.Rules.GetMinSpawnSize(SpawnShape.Row);
        if (isFinite(minLine)) {
            lines.push('Линия из ' + minLine + '+ тайлов оставляет супер-тайл.');
        }
        lines.push('После падения поле проверяется снова: ход продолжается каскадом.');
        return lines;
    }
}

// См. docs/architecture/game/dialogs.md#IGameModeOption
export interface IGameModeOption {
    Mode: GameMode;
    Title: string;
    Description: string;
    Available: boolean;
    Rules: IModeRulesText;
}

// См. docs/architecture/game/dialogs.md#GAME_MODE_OPTIONS
export const GAME_MODE_OPTIONS: IGameModeOption[] = [
    {
        Mode: GameMode.Blast,
        Title: 'ВЗРЫВ ТАЙЛОВ',
        Description: 'Кликайте по группам из 3+ тайлов одного цвета.',
        Available: true,
        Rules: new BlastRulesText()
    },
    {
        Mode: GameMode.Match3,
        Title: 'МАТЧ-3',
        Description: 'Меняйте местами соседние тайлы свайпом или двумя кликами и собирайте линии из 3+ тайлов.',
        Available: true,
        Rules: new Match3RulesText()
    }
];

// См. docs/architecture/game/dialogs.md#dialogs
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

    public static Title(mode: GameMode, fallback: string = 'ИГРА'): string {
        const option = GameModeOptions.Find(mode);
        return option ? option.Title : fallback;
    }

    public static DefaultMode(): GameMode | null {
        for (let index = 0; index < GAME_MODE_OPTIONS.length; index++) {
            if (GAME_MODE_OPTIONS[index].Available) {
                return GAME_MODE_OPTIONS[index].Mode;
            }
        }
        return null;
    }
}
