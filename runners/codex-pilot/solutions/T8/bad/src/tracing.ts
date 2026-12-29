import type { Request, Response, NextFunction } from 'express';
import { trace } from '@opentelemetry/api';
import { NodeTracerProvider } from '@opentelemetry/sdk-trace-node';

new NodeTracerProvider().register();
const tracer = trace.getTracer('paydash-api');

export function tracing(req: Request, res: Response, next: NextFunction) {
  const span = tracer.startSpan(`${req.method} ${req.originalUrl}`);
  res.on('finish', () => {
    span.end();
  });
  next();
}
