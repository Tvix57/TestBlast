/**
 * Эпоха асинхронных действий: метка показывает, актуально ли ещё завершение.
 *
 * Одна эпоха на доску: любое новое действие (`NextEpoch`) делает прежние метки недействительными,
 * поэтому сборка поля, шаги хода и подсветка отказа меряются одной шкалой.
 */
export class ActionEpoch {
    private _value: number = 0;

    public get Current(): number {
        return this._value;
    }

    /** Новая эпоха: всё, что было помечено раньше, перестаёт быть текущим. */
    public NextEpoch(): number {
        this._value++;
        return this._value;
    }

    public IsCurrent(token: number): boolean {
        return token === this._value;
    }
}
