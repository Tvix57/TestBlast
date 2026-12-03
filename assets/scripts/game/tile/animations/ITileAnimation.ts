import { TileAnimator } from '../TileAnimator';

/** Общая часть параметров кадра анимации: свой набор полей описывает `I*AnimationParams`. */
export interface ITileAnimationParams {
}

/**
 * Кадр анимации тайла: имя для логов и прогон через `TileAnimator`.
 * Узел тайла берётся из аниматора, поэтому вторым аргументом он не передаётся.
 */
export interface ITileAnimation<T extends ITileAnimationParams = ITileAnimationParams> {
    readonly Name: string;
    Play(animator: TileAnimator, params: T): Promise<void>;
}
