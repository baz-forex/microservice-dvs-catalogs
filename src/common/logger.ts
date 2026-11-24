import { Injectable, LoggerService } from '@nestjs/common';

@Injectable()
export class StructuredLogger implements LoggerService {
  private readonly sensitive = /token|x-id-acceso|authorization|password|secret/i;
  log(message: unknown, context?: string): void { this.write('info', message, context); }
  error(message: unknown, trace?: string, context?: string): void { this.write('error', message, context, trace); }
  warn(message: unknown, context?: string): void { this.write('warn', message, context); }
  debug(message: unknown, context?: string): void { this.write('debug', message, context); }
  verbose(message: unknown, context?: string): void { this.write('debug', message, context); }
  private write(level: string, message: unknown, context?: string, trace?: string): void {
    const payload = typeof message === 'object' && message !== null ? this.redact(message) : { message };
    process.stdout.write(`${JSON.stringify({ level, context, traceId: undefined, ...payload })}\n`);
    if (trace) process.stdout.write(`${JSON.stringify({ level: 'debug', context, trace })}\n`);
  }
  private redact(value: object): object {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, this.sensitive.test(key) ? '[REDACTED]' : item]));
  }
}
