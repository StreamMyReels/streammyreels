// Lint, typecheck and test with short output. Full output goes to .logs/.
//   npm run check              workspaces changed since origin/master
//   npm run check -- --all     everything (CI)
//   npm run check -- server    one workspace and those that depend on it
import { spawnSync } from 'node:child_process';
import { globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { stripVTControlCharacters } from 'node:util';

const MAX_LINES = 15;
const PREFIX = '@streammyreels/';
const args = process.argv.slice(2);

const workspaces = globSync('{apps,packages}/*/package.json').map((file) => {
  const pkg = JSON.parse(readFileSync(file, 'utf8'));
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  return {
    name: pkg.name.replace(PREFIX, ''),
    dir: dirname(file).replaceAll('\\', '/'),
    scripts: pkg.scripts ?? {},
    deps: deps
      .filter((d) => d.startsWith(PREFIX))
      .map((d) => d.replace(PREFIX, '')),
  };
});

function git(...a) {
  const r = spawnSync('git', a, { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
}

function select() {
  const all = workspaces.map((w) => w.name);
  if (args.includes('--all')) return all;
  if (args.length > 0) {
    const unknown = args.filter((a) => !all.includes(a));
    if (unknown.length > 0) {
      console.error(`Unknown: ${unknown.join(' ')}. Use: ${all.join(' ')}`);
      process.exit(2);
    }
    return args;
  }
  const base = git('merge-base', 'origin/master', 'HEAD');
  if (!base) return all;
  const files = [
    git('diff', '--name-only', base),
    git('ls-files', '--others', '--exclude-standard'),
  ]
    .join('\n')
    .split('\n')
    .filter(Boolean);
  // A changed lockfile or base config can affect every workspace.
  const shared = [
    'package.json',
    'package-lock.json',
    'packages/tsconfig.base.json',
  ];
  if (files.some((f) => shared.includes(f))) return all;
  return workspaces
    .filter((w) => files.some((f) => f.startsWith(`${w.dir}/`)))
    .map((w) => w.name);
}

const selected = new Set(select());
for (let size = -1; size !== selected.size; ) {
  size = selected.size;
  for (const w of workspaces) {
    if (w.deps.some((d) => selected.has(d))) selected.add(w.name);
  }
}

mkdirSync('.logs', { recursive: true });
class Runner {
  failed = false;

  run(label, command, commandArgs) {
    const r = spawnSync(command, commandArgs, {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      shell: process.platform === 'win32',
    });
    const output = stripVTControlCharacters(
      `${r.stdout ?? ''}${r.stderr ?? ''}${r.error ?? ''}`,
    );
    const log = `.logs/${label.replace(':', '-')}.log`;
    writeFileSync(log, output);
    if (r.status === 0) {
      console.log(`ok    ${label}`);
      return;
    }
    this.failed = true;
    console.log(`FAIL  ${label}  (full output: ${log})`);
    const lines = output.split('\n').filter((l) => l.trim());
    const errors = lines.filter((l) =>
      /error|━━|✖|not ok|expected|actual/i.test(l),
    );
    const shown = (errors.length > 0 ? errors : lines).slice(0, MAX_LINES);
    for (const line of shown) console.log(`      ${line.slice(0, 200)}`);
  }
}

const runner = new Runner();
runner.run('lint', 'npx', ['biome', 'check', '--max-diagnostics=10', '.']);
runner.run('structure', 'node', ['.github/scripts/check-structure.mjs']);
for (const w of workspaces.filter((w) => selected.has(w.name))) {
  for (const script of ['typecheck', 'test']) {
    if (!w.scripts[script]) continue;
    runner.run(`${w.name}:${script}`, 'npm', [
      'run',
      '-s',
      script,
      '-w',
      w.dir,
    ]);
  }
}
process.exit(runner.failed ? 1 : 0);
