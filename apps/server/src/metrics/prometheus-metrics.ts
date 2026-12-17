import { statfs } from 'node:fs/promises';
import type { Store } from '@streammyreels/db';
import { downloadStatuses } from '@streammyreels/shared';
import {
  Counter,
  collectDefaultMetrics,
  Gauge,
  Histogram,
  Registry,
} from 'prom-client';
import type { Metrics } from './metrics.ts';
import { routeName } from './route-name.ts';

export class PrometheusMetrics implements Metrics {
  readonly #registry = new Registry();
  readonly #requests = new Counter({
    name: 'streammyreels_http_requests_total',
    help: 'Requests answered',
    labelNames: ['method', 'route', 'status'],
    registers: [this.#registry],
  });
  readonly #requestDuration = new Histogram({
    name: 'streammyreels_http_request_duration_seconds',
    help: 'Time until an answer starts. Sending a video takes longer.',
    labelNames: ['route'],
    buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 5],
    registers: [this.#registry],
  });
  readonly #downloadDuration = new Histogram({
    name: 'streammyreels_download_duration_seconds',
    help: 'Time from taking a download out of the queue to its end',
    labelNames: ['result'],
    buckets: [1, 5, 15, 30, 60, 300, 900, 3600],
    registers: [this.#registry],
  });

  constructor(store: Store, dataDir: string) {
    collectDefaultMetrics({ register: this.#registry });
    // Shows zero instead of nothing before the first download.
    this.#downloadDuration.zero({ result: 'done' });
    this.#downloadDuration.zero({ result: 'failed' });
    new Gauge({
      name: 'streammyreels_downloads',
      help: 'Downloads in the library by status',
      labelNames: ['status'],
      registers: [this.#registry],
      async collect() {
        const counts = await store.countByStatus();
        for (const status of downloadStatuses)
          this.set({ status }, counts[status] ?? 0);
      },
    });
    new Gauge({
      name: 'streammyreels_disk_bytes',
      help: 'Space on the disk with the videos',
      labelNames: ['kind'],
      registers: [this.#registry],
      async collect() {
        const disk = await statfs(dataDir);
        this.set({ kind: 'size' }, disk.blocks * disk.bsize);
        this.set({ kind: 'free' }, disk.bavail * disk.bsize);
      },
    });
  }

  onRequest(
    method: string,
    path: string,
    status: number,
    seconds: number,
  ): void {
    const route = routeName(path);
    this.#requests.inc({ method, route, status });
    this.#requestDuration.observe({ route }, seconds);
  }

  onDownload(result: 'done' | 'failed', seconds: number): void {
    this.#downloadDuration.observe({ result }, seconds);
  }

  /** Everything measured so far, in the format of Prometheus. */
  text(): Promise<string> {
    return this.#registry.metrics();
  }
}
