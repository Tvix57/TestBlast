// См. docs/architecture/core/determinism.md#ITimeSource
export interface ITimeSource {
    Now(): number;
}

// См. docs/architecture/core/determinism.md#time-source
export class SystemTimeSource implements ITimeSource {
    public Now(): number {
        return Date.now();
    }
}
