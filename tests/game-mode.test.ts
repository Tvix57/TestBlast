import { GameMode } from '../assets/scripts/core/GameMode';
import { GAME_MODE_OPTIONS, GameModeOptions } from '../assets/scripts/game/dialogs/GameModeOptions';

describe('GameMode: enum режимов', () => {
    it('содержит blast и match-3', () => {
        expect(GameMode.Blast).toBe(0);
        expect(GameMode.Match3).toBe(1);
    });
});

describe('GameModeOptions: каталог главного меню', () => {
    it('содержит blast и match-3, match-3 пока недоступен', () => {
        expect(GAME_MODE_OPTIONS.map((option) => option.Mode)).toEqual([GameMode.Blast, GameMode.Match3]);
        expect(GameModeOptions.IsAvailable(GameMode.Blast)).toBe(true);
        expect(GameModeOptions.IsAvailable(GameMode.Match3)).toBe(false);
        GAME_MODE_OPTIONS.forEach((option) => {
            expect(option.Title.length).toBeGreaterThan(0);
            expect(option.Description.length).toBeGreaterThan(0);
        });
    });

    it('GameModeOptions.Find возвращает описание или null для неизвестного режима', () => {
        expect(GameModeOptions.Find(GameMode.Blast).Title).toBe('ВЗРЫВ ТАЙЛОВ');
        expect(GameModeOptions.Find(GameMode.Match3).Title).toBe('МАТЧ-3');
        expect(GameModeOptions.Find(99 as GameMode)).toBeNull();
        expect(GameModeOptions.IsAvailable(99 as GameMode)).toBe(false);
    });
});
