import { GameMode } from '../../core/GameMode';
import { GameSession } from '../../core/GameSession';
import { IGameModeOption } from './GameModeOptions';

export class TextUtil {
    public static Plural(count: number, one: string, few: string, many: string): string {
        const mod100 = Math.abs(count) % 100;
        const mod10 = mod100 % 10;
        if (mod100 >= 11 && mod100 <= 14) {
            return many;
        }
        if (mod10 === 1) {
            return one;
        }
        if (mod10 >= 2 && mod10 <= 4) {
            return few;
        }
        return many;
    }

    public static BuildRules(game: GameSession, mode: GameMode = GameMode.Blast): string {
        const lines: string[] = [];
        lines.push('Уровень ' + game.Level + '.');
        if (game.Config.match.targetScore > 0) {
            lines.push('Цель: ' + game.Config.match.targetScore + ' очков.');
        }

        const limits = TextUtil.buildLimits(game);
        if (limits.length > 0) {
            lines.push('Лимиты: ' + limits.join(' и ') + '.');
        }

        if (mode === GameMode.Match3) {
            TextUtil.pushMatch3Rules(game, lines);
        } else {
            TextUtil.pushBlastRules(game, lines);
        }
        return lines.join('\n');
    }

    public static BuildModeHint(options: IGameModeOption[]): string {
        const lines: string[] = ['Выберите режим игры:'];
        options.forEach((option) => {
            lines.push('• ' + option.Title + ' — ' + option.Description);
        });
        return lines.join('\n');
    }

    private static buildLimits(game: GameSession): string[] {
        const match = game.Config.match;
        const limits: string[] = [];
        if (match.movesLimit > 0) {
            limits.push(match.movesLimit + ' ' + TextUtil.Plural(match.movesLimit, 'ход', 'хода', 'ходов'));
        }
        if (match.timeLimitSeconds > 0) {
            limits.push(match.timeLimitSeconds + ' '
                + TextUtil.Plural(match.timeLimitSeconds, 'секунда', 'секунды', 'секунд'));
        }
        return limits;
    }

    private static pushBlastRules(game: GameSession, lines: string[]): void {
        lines.push('Жмите на группу из ' + game.Config.board.minGroupSize + '+ тайлов одного цвета.');

        const spawnRules = (game.Rules.Config.superTiles && game.Rules.Config.superTiles.spawnRules) || [];
        const minSuper = spawnRules.reduce((min, rule) => Math.min(min, rule.minGroupSize), Infinity);
        if (isFinite(minSuper)) {
            lines.push('Группа ' + minSuper + '+ оставляет супер-тайл.');
        }
    }

    private static pushMatch3Rules(game: GameSession, lines: string[]): void {
        lines.push('Свайпайте соседние тайлы, чтобы поменять их местами.');
        lines.push('Собирайте линии из ' + game.Config.board.minGroupSize + '+ тайлов одного цвета.');
    }
}
