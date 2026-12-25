import { MatchKind } from '../../core/MatchParts';

// См. docs/architecture/game/dialogs.md#IMatchKindOption
export interface IMatchKindOption {
    Kind: MatchKind;
    Title: string;
    Description: string;
}

// См. docs/architecture/game/dialogs.md#MATCH_KIND_OPTIONS
export const MATCH_KIND_OPTIONS: IMatchKindOption[] = [
    {
        Kind: MatchKind.Config,
        Title: 'С ЛИМИТАМИ',
        Description: 'цели и лимиты берутся из конфига уровня.'
    },
    {
        Kind: MatchKind.Endless,
        Title: 'БЕСКОНЕЧНЫЙ',
        Description: 'ни целей, ни лимитов: матч идёт, пока вы не выйдете в меню.'
    }
];

// См. docs/architecture/game/dialogs.md#dialogs
export class MatchKindOptions {
    public static Find(kind: MatchKind): IMatchKindOption | null {
        for (let index = 0; index < MATCH_KIND_OPTIONS.length; index++) {
            if (MATCH_KIND_OPTIONS[index].Kind === kind) {
                return MATCH_KIND_OPTIONS[index];
            }
        }
        return null;
    }

    public static Title(kind: MatchKind, fallback: string = 'МАТЧ'): string {
        const option = MatchKindOptions.Find(kind);
        return option ? option.Title : fallback;
    }
}
