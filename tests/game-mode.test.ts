import { GameMode } from '../assets/scripts/core/GameMode';
import { GAME_MODE_OPTIONS, GameModeOptions } from '../assets/scripts/game/dialogs/GameModeOptions';
import { createGame } from './helpers';

describe('GameMode: enum режимов', () => {
    it('содержит blast и match-3', () => {
        expect(GameMode.Blast).toBe(0);
        expect(GameMode.Match3).toBe(1);
    });
});

describe('GameModeOptions: каталог главного меню', () => {
    it('содержит blast и match-3, оба режима доступны', () => {
        expect(GAME_MODE_OPTIONS.map((option) => option.Mode)).toEqual([GameMode.Blast, GameMode.Match3]);
        expect(GameModeOptions.IsAvailable(GameMode.Blast)).toBe(true);
        expect(GameModeOptions.IsAvailable(GameMode.Match3)).toBe(true);
        GAME_MODE_OPTIONS.forEach((option) => {
            expect(option.Title.length).toBeGreaterThan(0);
            expect(option.Description.length).toBeGreaterThan(0);
            expect(option.Description).not.toContain('Скоро');
        });
    });

    it('GameModeOptions.Find возвращает описание или null для неизвестного режима', () => {
        expect(GameModeOptions.Find(GameMode.Blast).Title).toBe('ВЗРЫВ ТАЙЛОВ');
        expect(GameModeOptions.Find(GameMode.Match3).Title).toBe('МАТЧ-3');
        expect(GameModeOptions.Find(99 as GameMode)).toBeNull();
        expect(GameModeOptions.IsAvailable(99 as GameMode)).toBe(false);
    });

    it('каждый пункт каталога сам строит текст своих правил', () => {
        const game = createGame({ targetScore: 500 });

        GAME_MODE_OPTIONS.forEach((option) => {
            expect(option.Rules.Build(game).length).toBeGreaterThan(0);
        });
        expect(GameModeOptions.Find(GameMode.Match3).Rules.Build(game).join('\n')).toContain('Свайпайте');
        expect(GameModeOptions.Find(GameMode.Blast).Rules.Build(game).join('\n')).toContain('Жмите на группу');
    });

    it('GameModeOptions.Title даёт заголовок каталога или запасной текст', () => {
        expect(GameModeOptions.Title(GameMode.Match3)).toBe('МАТЧ-3');
        expect(GameModeOptions.Title(99 as GameMode)).toBe('ИГРА');
        expect(GameModeOptions.Title(99 as GameMode, 'РЕЖИМ')).toBe('РЕЖИМ');
    });

    it('режим по умолчанию — первый доступный пункт каталога, а не литерал в контроллере', () => {
        const available = GAME_MODE_OPTIONS.filter((option) => option.Available);

        expect(GameModeOptions.DefaultMode()).toBe(available[0].Mode);
    });
});
