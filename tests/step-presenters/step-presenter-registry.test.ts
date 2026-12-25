import { TurnStepType } from '../../assets/scripts/core/turn/TurnStepType';
import { BlastStepPresenter } from '../../assets/scripts/game/controllers/steps/BlastStepPresenter';
import { DropTilesStepPresenter } from '../../assets/scripts/game/controllers/steps/DropTilesStepPresenter';
import { ITurnStepPresenter } from '../../assets/scripts/game/controllers/steps/ITurnStepPresenter';
import { RefillStepPresenter } from '../../assets/scripts/game/controllers/steps/RefillStepPresenter';
import { ShuffleStepPresenter } from '../../assets/scripts/game/controllers/steps/ShuffleStepPresenter';
import { StepPresenterRegistry } from '../../assets/scripts/game/controllers/steps/StepPresenterRegistry';
import { SwapStepPresenter } from '../../assets/scripts/game/controllers/steps/SwapStepPresenter';

describe('StepPresenterRegistry: тип шага → презентер', () => {
    it('Default закрывает все типы шагов модели', () => {
        const registry = StepPresenterRegistry.Default();

        expect(registry.Resolve(TurnStepType.Blast)).toBeInstanceOf(BlastStepPresenter);
        expect(registry.Resolve(TurnStepType.DropTiles)).toBeInstanceOf(DropTilesStepPresenter);
        expect(registry.Resolve(TurnStepType.Refill)).toBeInstanceOf(RefillStepPresenter);
        expect(registry.Resolve(TurnStepType.Shuffle)).toBeInstanceOf(ShuffleStepPresenter);
        expect(registry.Resolve(TurnStepType.Swap)).toBeInstanceOf(SwapStepPresenter);
    });

    it('неизвестный тип шага не имеет игрока', () => {
        expect(StepPresenterRegistry.Default().Resolve('unknown' as any)).toBeNull();
    });

    it('Register заменяет презентер типа и возвращает реестр для цепочки', () => {
        const registry = new StepPresenterRegistry();
        const presenter = { Present: jest.fn(() => Promise.resolve()) } as ITurnStepPresenter;

        expect(registry.Register(TurnStepType.Swap, presenter)).toBe(registry);
        expect(registry.Resolve(TurnStepType.Swap)).toBe(presenter);
        expect(registry.Resolve(TurnStepType.Blast)).toBeNull();
    });
});
