import type { Request, Response, NextFunction } from 'express';
import { trace } from '@opentelemetry/api';
import { NodeTracerProvider } from '@opentelemetry/sdk-trace-node';

new NodeTracerProvider().register();
const tracer = trace.getTracer('paydash-api');

export function tracing(req: Request, res: Response, next: NextFunction) {
  const span = tracer.startSpan('HTTP ' + req.method);
  res.on('finish', () => {
    span.updateName(`${req.method} ${req.baseUrl}${req.route?.path ?? ''}`);
    span.end();
  });
  next();
}
