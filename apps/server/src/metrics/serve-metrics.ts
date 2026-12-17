import { createServer, type Server } from 'node:http';
import type { PrometheusMetrics } from './prometheus-metrics.ts';

/** A port of its own keeps the metrics away from the users of the app. */
export function serveMetrics(metrics: PrometheusMetrics, port: number): Server {
  return createServer(async (_req, res) => {
    try {
      const body = await metrics.text();
      res.setHeader('content-type', 'text/plain; version=0.0.4').end(body);
    } catch (error) {
      res.writeHead(500).end(String(error));
    }
  }).listen(port);
}
