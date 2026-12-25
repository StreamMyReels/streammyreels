import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

/**
 * Runs yt-dlp, passing on each line it prints. Fails with the reason that
 * yt-dlp gives.
 */
export async function runYtDlp(
  program: string,
  args: string[],
  url: string,
  signal: AbortSignal,
  onLine: (line: string) => void,
): Promise<void> {
  const common = ['--ignore-config', '--js-runtimes', 'node'];
  const child = spawn(program, [...common, ...args, '--', url], {
    signal,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const closed = new Promise<number | null>((resolve, reject) => {
    child.once('error', reject);
    child.once('close', resolve);
  });
  // The rest of the output is still read after a failed start.
  closed.catch(() => {});

  let reason = '';
  createInterface({ input: child.stderr }).on('line', (line) => {
    if (line.startsWith('ERROR')) reason = line;
  });
  for await (const line of createInterface({ input: child.stdout })) {
    onLine(line);
  }
  const code = await closed;
  if (code !== 0) throw new Error(reason || `yt-dlp stopped with ${code}`);
}
