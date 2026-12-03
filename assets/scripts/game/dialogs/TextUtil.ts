import { GameMode } from '../../core/GameMode';
import { GameSession } from '../../core/GameSession';
import { MatchKind } from '../../core/MatchParts';
import { GameModeOptions } from './GameModeOptions';
import { MatchKindOptions } from './MatchKindOptions';

/** Пункт меню для текста: заголовок и пояснение, каталог решает, откуда они берутся. */
export interface ITextOption {
    Title: string;
    Description: string;
}

/** Тексты для видов: форматирование чисел и склонений и сборка правил из каталогов режимов. */
export class TextUtil {
    /** Остаток времени как `м:сс`: доли секунды округляются вверх, отрицательное время даёт `0:00`. */
    public static MmSs(remainingSeconds: number): string {
        const total = Math.max(0, Math.ceil(remainingSeconds));
        const minutes = Math.floor(total / 60);
        const seconds = total % 60;
        return minutes + ':' + (seconds < 10 ? '0' : '') + seconds;
    }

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
        if (game.TargetScore > 0) {
            lines.push('Цель: ' + game.TargetScore + ' очков.');
        }

        const limits = TextUtil.buildLimits(game);
        if (limits.length > 0) {
            lines.push('Лимиты: ' + limits.join(' и ') + '.');
        }

        TextUtil.pushKindLine(game, lines);

        const option = GameModeOptions.Find(mode);
        if (option) {
            option.Rules.Build(game).forEach((line) => lines.push(line));
        }
        return lines.join('\n');
    }

    public static BuildModeHint(options: ITextOption[]): string {
        return TextUtil.buildHint('Выберите режим игры:', options);
    }

    /** Подсказка о виде матча: с лимитами конфига или без них. */
    public static BuildKindHint(options: ITextOption[]): string {
        return TextUtil.buildHint('Вид матча:', options);
    }

    private static buildHint(header: string, options: ITextOption[]): string {
        const lines: string[] = [header];
        options.forEach((option) => {
            lines.push('• ' + option.Title + ' — ' + option.Description);
        });
        return lines.join('\n');
    }

    /** Бесконечный матч: цель и лимиты не действуют, об этом говорит каталог видов. */
    private static pushKindLine(game: GameSession, lines: string[]): void {
        const option = MatchKindOptions.Find(MatchKind.Endless);
        if (game.IsEndless && option) {
            lines.push(option.Title + ': ' + option.Description);
        }
    }

    private static buildLimits(game: GameSession): string[] {
        const match = game.MatchLimits;
        const limits: string[] = [];
        if (match.MovesLimit > 0) {
            limits.push(match.MovesLimit + ' ' + TextUtil.Plural(match.MovesLimit, 'ход', 'хода', 'ходов'));
        }
        if (match.TimeLimitSeconds > 0) {
            limits.push(match.TimeLimitSeconds + ' '
                + TextUtil.Plural(match.TimeLimitSeconds, 'секунда', 'секунды', 'секунд'));
        }
        return limits;
    }
}
