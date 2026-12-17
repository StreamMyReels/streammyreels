// Keeps the code in small files with clear borders. Run by check.mjs.
//   - No file has more than 300 lines.
//   - A file declares one class, enum, or exported type, and one component.
//   - Other folders import a subpackage through its index.ts only.
//   - An index.ts exports only what is used outside its folder.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path/posix';

const MAX_LINES = 300;
const GENERATED = /package-lock\.json$|\/migrations\/|\.(png|svg|ico)$/;

const isCode = (file) => /\.tsx?$/.test(file);
const isTest = (file) => file.includes('/test/');
const isIndex = (file) => /^index\.tsx?$/.test(basename(file));
const count = (text, pattern) => text.match(pattern)?.length ?? 0;

function readFiles() {
  const list = spawnSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard'],
    { encoding: 'utf8' },
  );
  return new Map(
    list.stdout
      .split('\n')
      .filter((f) => f && !GENERATED.test(f) && existsSync(f))
      .map((f) => [f, readFileSync(f, 'utf8')]),
  );
}

class StructureCheck {
  #files = readFiles();
  #errors = [];

  /** Returns what is wrong. */
  run() {
    for (const [file, text] of this.#files) {
      const lines = text.split('\n').length - 1;
      if (lines > MAX_LINES) {
        this.#errors.push(`${file}: ${lines} lines, the limit is ${MAX_LINES}`);
      }
      if (!isCode(file)) continue;
      if (isIndex(file)) this.#checkIndex(file, text);
      if (isTest(file)) continue;
      this.#checkDeclarations(file, text);
      this.#checkImports(file, text);
    }
    return this.#errors;
  }

  #checkDeclarations(file, text) {
    const types =
      count(text, /^(export )?(default )?(abstract )?(class|enum) /gm) +
      count(text, /^export (interface|type) \w/gm);
    if (types > 1)
      this.#errors.push(`${file}: ${types} types, use a file for each`);
    const components = count(text, /^(export )?(default )?function [A-Z]/gm);
    if (components > 1) {
      this.#errors.push(
        `${file}: ${components} components, use a file for each`,
      );
    }
  }

  #checkImports(file, text) {
    for (const [, path] of text.matchAll(/from '(\.{1,2}\/[^']+)'/g)) {
      const target = join(dirname(file), path);
      const folder = dirname(target);
      const inside = `${dirname(file)}/`.startsWith(`${folder}/`);
      const hasIndex = [...this.#files.keys()].some(
        (f) => dirname(f) === folder && isIndex(f),
      );
      if (!inside && hasIndex && !isIndex(target)) {
        this.#errors.push(
          `${file}: import ${path} through the index.ts of its folder`,
        );
      }
    }
  }

  #checkIndex(file, text) {
    const folder = `${dirname(file)}/`;
    const names = [...text.matchAll(/^export (?:type )?\{([^}]*)\}/gm)]
      .flatMap(([, list]) => list.split(','))
      .map((name) => name.trim().replace(/^type /, ''))
      .filter(Boolean);
    for (const name of names) {
      const used = [...this.#files].some(
        ([f, t]) =>
          !f.startsWith(folder) &&
          /\.(tsx?|mdx|astro)$/.test(f) &&
          new RegExp(`import[^;]*\\b${name}\\b[^;]*from`).test(t),
      );
      if (!used)
        this.#errors.push(`${file}: ${name} is not used outside ${folder}`);
    }
  }
}

const errors = new StructureCheck().run();
for (const error of errors) console.error(`error: ${error}`);
process.exit(errors.length > 0 ? 1 : 0);
