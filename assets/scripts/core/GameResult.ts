// См. docs/architecture/core/session/lifecycle.md#GameState
export enum GameState {
    Waiting = 'waiting',
    Playing = 'playing',
    Finished = 'finished'
}

// См. docs/architecture/core/session/lifecycle.md#GameResult
export enum GameResult {
    None = 'none',
    Win = 'win',
    Lose = 'lose'
}
