import { Board } from '../Board';

/**
 * Правила поля, которые нужны общему коду режимов.
 *
 * Режим передаёт сам класс правил (статические методы), а не экземпляр:
 * общему перемешиванию нужен только `HasAvailableMove`.
 */
export interface IFieldRules {
    HasAvailableMove(board: Board, minGroupSize: number): boolean;
}
