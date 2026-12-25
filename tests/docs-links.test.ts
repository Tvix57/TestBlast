import * as fs from 'fs';
import * as path from 'path';
import * as ts from 'typescript';

import { ASSETS_DIR, walkFiles } from './helpers';

const ROOT_DIR = path.join(__dirname, '..');
const SCRIPTS_DIR = path.join(ASSETS_DIR, 'scripts');
const DOCS_DIR = path.join(ROOT_DIR, 'docs');
const LINK_RE = /\/\/\s*См\.\s*(docs\/[^\s#]+)#([^\s]+)/;
const CLASS_DECL_RE = /^\s*(?:export\s+)?(?:default\s+)?(?:abstract\s+)?class\s+([A-Za-z0-9_$]+)/;
const HEADING_RE = /^(#{3,6})\s+(.+?)\s*$/;
const ANCHOR_LINE_RE = /^<a id="[^"]+"><\/a>$/;
const LINK_LOOKUP_LINES = 5;

interface IClassLink {
    File: string;
    Anchor: string;
}

interface IClassMember {
    Class: string;
    Member: string;
}

function readLines(file: string): string[] {
    return fs.readFileSync(file, 'utf8').split(/\r?\n/);
}

function relativePath(file: string): string {
    return path.relative(ROOT_DIR, file).split(path.sep).join('/');
}

function cleanAnchor(anchor: string): string {
    return anchor.replace(/[.:]+$/, '') || anchor;
}

/** Имя класса в якоре: `Match3Cascade` → `match3-cascade` (как в wf-doc-links). */
function kebabCase(name: string): string {
    return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

/** Якорь из заголовка: расширение wf-doc-links считает его по этому же правилу. */
function slugify(text: string): string {
    return text.trim().toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
}

function collectAnchors(lines: string[]): Set<string> {
    const anchors = new Set<string>();
    lines.forEach((line) => {
        const explicit = /<a id="([^"]+)"/.exec(line);
        if (explicit) {
            anchors.add(explicit[1]);
        }
        const heading = HEADING_RE.exec(line);
        if (heading) {
            anchors.add(slugify(heading[2]));
        }
    });
    return anchors;
}

/** Якорь раздела класса: null — раздела нет, пустая строка — заголовок без якоря. */
function classSectionAnchor(lines: string[], className: string): string {
    for (let index = 0; index < lines.length; index++) {
        const heading = HEADING_RE.exec(lines[index]);
        if (!heading || heading[2].trim() !== className) {
            continue;
        }
        const anchor = /^<a id="([^"]+)">/.exec((lines[index + 1] || '').trim());
        return anchor ? anchor[1] : '';
    }
    return null;
}

/** Ссылка над объявлением класса: пустые строки и декораторы поиск не прерывают. */
function classLinkAbove(lines: string[], index: number): IClassLink | null {
    for (let i = index - 1; i >= Math.max(0, index - LINK_LOOKUP_LINES); i--) {
        const link = LINK_RE.exec(lines[i]);
        if (link) {
            return { File: link[1], Anchor: cleanAnchor(link[2]) };
        }
        const trimmed = lines[i].trim();
        if (trimmed !== '' && !trimmed.startsWith('@')) {
            return null;
        }
    }
    return null;
}

/** Члены класса: методы, поля, константы и параметры-свойства конструктора. */
function classMembers(source: string, file: string): IClassMember[] {
    const result: IClassMember[] = [];
    const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
    sourceFile.statements.forEach((statement) => {
        if (!ts.isClassDeclaration(statement) || !statement.name) {
            return;
        }
        const className = statement.name.text;
        statement.members.forEach((member) => {
            if (ts.isConstructorDeclaration(member)) {
                result.push({ Class: className, Member: 'constructor' });
                member.parameters.forEach((parameter) => {
                    if (parameter.modifiers && parameter.modifiers.length > 0 && parameter.name) {
                        result.push({ Class: className, Member: parameter.name.getText() });
                    }
                });
                return;
            }
            const name = (member as ts.NamedDeclaration).name;
            if (name && (ts.isIdentifier(name) || ts.isStringLiteral(name))) {
                result.push({ Class: className, Member: name.getText() });
            }
        });
    });
    return result;
}

describe('Ссылки кода на документацию', () => {
    const scriptFiles = walkFiles(SCRIPTS_DIR, []).filter((file) => file.endsWith('.ts'));
    const docLines = new Map<string, string[]>();
    walkFiles(DOCS_DIR, [])
        .filter((file) => file.endsWith('.md'))
        .forEach((file) => docLines.set(relativePath(file), readLines(file)));

    it('каждая строка «См. docs/...» указывает на существующий файл и якорь', () => {
        const problems: string[] = [];
        scriptFiles.forEach((file) => {
            readLines(file).forEach((line, index) => {
                const link = LINK_RE.exec(line);
                if (!link) {
                    return;
                }
                const where = `${relativePath(file)}:${index + 1}`;
                const doc = docLines.get(path.posix.normalize(link[1]));
                if (!doc) {
                    problems.push(`${where}: нет файла ${link[1]}`);
                    return;
                }
                if (!collectAnchors(doc).has(cleanAnchor(link[2]))) {
                    problems.push(`${where}: нет якоря ${link[2]}`);
                }
            });
        });
        expect(problems).toEqual([]);
    });

    it('раздел документации уровня класса начинается с блочного якоря', () => {
        const problems: string[] = [];
        docLines.forEach((lines, rel) => {
            lines.forEach((line, index) => {
                if (!HEADING_RE.test(line)) {
                    return;
                }
                if (!ANCHOR_LINE_RE.test((lines[index + 1] || '').trim())) {
                    problems.push(`${rel}:${index + 1}: ${line}`);
                }
            });
        });
        expect(problems).toEqual([]);
    });

    it('класс ссылается на свой раздел, если документация содержит раздел класса', () => {
        const problems: string[] = [];
        scriptFiles.forEach((file) => {
            const lines = readLines(file);
            lines.forEach((line, index) => {
                const declaration = CLASS_DECL_RE.exec(line);
                if (!declaration) {
                    return;
                }
                const link = classLinkAbove(lines, index);
                const doc = link ? docLines.get(path.posix.normalize(link.File)) : null;
                if (!doc) {
                    return;
                }
                const own = classSectionAnchor(doc, declaration[1]);
                if (own === null) {
                    return;
                }
                const expected = kebabCase(declaration[1]);
                if (link.Anchor !== expected || own !== expected) {
                    problems.push(
                        `${relativePath(file)}:${index + 1}: ${declaration[1]} → #${link.Anchor}`
                        + `, раздел класса ${own || 'без якоря'}`
                    );
                }
            });
        });
        expect(problems).toEqual([]);
    });

    it('у каждого поля, метода и константы класса есть пункт с якорем в его документации', () => {
        const problems: string[] = [];
        scriptFiles.forEach((file) => {
            const lines = readLines(file);
            const links = new Map<string, IClassLink>();
            lines.forEach((line, index) => {
                const declaration = CLASS_DECL_RE.exec(line);
                const link = declaration ? classLinkAbove(lines, index) : null;
                if (declaration && link) {
                    links.set(declaration[1], link);
                }
            });
            const members = classMembers(lines.join('\n'), file);
            members.forEach((member) => {
                const link = links.get(member.Class);
                const doc = link ? docLines.get(path.posix.normalize(link.File)) : null;
                if (!doc) {
                    return;
                }
                const expected = `${kebabCase(member.Class)}-${member.Member}`;
                if (!collectAnchors(doc).has(expected)) {
                    problems.push(`${relativePath(file)}: ${member.Class}.${member.Member} → #${expected}`);
                }
            });
        });
        expect(problems).toEqual([]);
    });
});
