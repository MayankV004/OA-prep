import { NodeSDK } from '@opentelemetry/sdk-node';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } from '@opentelemetry/semantic-conventions';
import { logger } from './logger';

let sdk: NodeSDK | null = null;

export function initOpenTelemetry() {
  if (sdk) return;

  const resource = resourceFromAttributes({
    [ATTR_SERVICE_NAME]: process.env.OTEL_SERVICE_NAME || 'oa-prep',
    [ATTR_SERVICE_VERSION]: '0.1.0',
    environment: process.env.NODE_ENV || 'development',
  });

  sdk = new NodeSDK({
    resource,
  });

  try {
    sdk.start();
    logger.info('OpenTelemetry telemetry engine active');
  } catch (error) {
    logger.error('Failed to initialize OpenTelemetry SDK', {
      error: error instanceof Error ? error.message : String(error),
    });
  }

  // Gracefully shutdown OpenTelemetry on process exit
  process.on('SIGTERM', async () => {
    try {
      await sdk?.shutdown();
      logger.info('OpenTelemetry SDK shut down cleanly');
    } catch (err) {
      logger.error('Error shutting down OpenTelemetry SDK', {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });
}
