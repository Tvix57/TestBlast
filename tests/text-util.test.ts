import { GameMode } from '../assets/scripts/core/GameMode';
import { SpawnShape } from '../assets/scripts/core/SpawnShape';
import { GAME_MODE_OPTIONS } from '../assets/scripts/game/dialogs/GameModeOptions';
import { TextUtil } from '../assets/scripts/game/dialogs/TextUtil';
import { createGame } from './helpers';

describe('TextUtil: правила и склонения из конфигов', () => {
    it('подставляет лимиты с правильными склонениями', () => {
        const one = createGame({ movesLimit: 1, timeLimitSeconds: 1, targetScore: 100 });
        expect(TextUtil.BuildRules(one)).toContain('1 ход и 1 секунда');

        const few = createGame({ movesLimit: 3, timeLimitSeconds: 22, targetScore: 100 });
        expect(TextUtil.BuildRules(few)).toContain('3 хода и 22 секунды');

        const many = createGame({ movesLimit: 11, timeLimitSeconds: 37, targetScore: 100 });
        expect(TextUtil.BuildRules(many)).toContain('11 ходов и 37 секунд');
    });

    it('берёт порог супер-тайла из правил, а не из литерала', () => {
        const game = createGame({ targetScore: 500 });
        const text = TextUtil.BuildRules(game);
        const minSuper = game.Rules.GetMinSpawnSize();

        expect(text).toContain('Группа ' + minSuper + '+ оставляет супер-тайл.');
        expect(text).toContain('Уровень ' + game.Level + '.');
        expect(text).toContain('Цель: ' + game.Config.match.targetScore + ' очков.');
        expect(text).toContain('из ' + game.Config.board.minGroupSize + '+ тайлов');
    });

    it('без лимитов строка «Лимиты» не выводится', () => {
        const game = createGame({ movesLimit: 0, timeLimitSeconds: 0, targetScore: 100 });

        expect(TextUtil.BuildRules(game)).not.toContain('Лимиты:');
    });

    it('для match-3 правила описывают свайп, а не клик по группе', () => {
        const game = createGame({ targetScore: 500 });
        const text = TextUtil.BuildRules(game, GameMode.Match3);

        expect(text).toContain('Свайпайте соседние тайлы');
        expect(text).toContain('двумя кликами');
        expect(text).toContain('Собирайте линии из ' + game.Config.board.minGroupSize + '+ тайлов');
        expect(text).toContain('Линия из ' + game.Rules.GetMinSpawnSize(SpawnShape.Row) + '+ тайлов оставляет супер-тайл.');
        expect(text).toContain('каскадом');
        expect(text).not.toContain('Жмите на группу');
    });

    it('для режима вне каталога выводит только общие строки', () => {
        const game = createGame({ targetScore: 500 });
        const text = TextUtil.BuildRules(game, 99 as GameMode);

        expect(text).toContain('Уровень ' + game.Level + '.');
        expect(text).not.toContain('Жмите на группу');
        expect(text).not.toContain('Свайпайте');
    });

    it('подсказка меню собирается из каталога режимов', () => {
        const hint = TextUtil.BuildModeHint(GAME_MODE_OPTIONS);

        expect(hint).toContain('Выберите режим игры');
        GAME_MODE_OPTIONS.forEach((option) => {
            expect(hint).toContain(option.Title + ' — ' + option.Description);
        });
    });

    it('Plural покрывает 11–14 и нули', () => {
        expect(TextUtil.Plural(0, 'ход', 'хода', 'ходов')).toBe('ходов');
        expect(TextUtil.Plural(1, 'ход', 'хода', 'ходов')).toBe('ход');
        expect(TextUtil.Plural(4, 'ход', 'хода', 'ходов')).toBe('хода');
        expect(TextUtil.Plural(12, 'ход', 'хода', 'ходов')).toBe('ходов');
        expect(TextUtil.Plural(21, 'ход', 'хода', 'ходов')).toBe('ход');
        expect(TextUtil.Plural(22, 'ход', 'хода', 'ходов')).toBe('хода');
    });
});

describe('TextUtil: остаток времени в HUD и итогах', () => {
    it('секунды округляются вверх и дополняются нулём', () => {
        expect(TextUtil.MmSs(0)).toBe('0:00');
        expect(TextUtil.MmSs(9)).toBe('0:09');
        expect(TextUtil.MmSs(59.2)).toBe('1:00');
        expect(TextUtil.MmSs(65)).toBe('1:05');
        expect(TextUtil.MmSs(600)).toBe('10:00');
    });

    it('отрицательный остаток не уходит в минус', () => {
        expect(TextUtil.MmSs(-12)).toBe('0:00');
    });
});
