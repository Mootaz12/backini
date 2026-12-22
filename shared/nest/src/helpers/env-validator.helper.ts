import { plainToInstance, type ClassConstructor } from 'class-transformer';
import { validateSync } from 'class-validator';

/** Builds a ConfigModule `validate` fn; it returns the converted instance. */
export const createEnvValidator =
  <T extends object>(schema: ClassConstructor<T>) =>
  (config: Record<string, unknown>): T => {
    const env = plainToInstance(schema, config, {
      enableImplicitConversion: true,
    });
    const errors = validateSync(env);
    if (errors.length) {
      throw new Error(
        `Invalid environment:\n${errors.map((e) => ` - ${e.toString()}`).join('\n')}`,
      );
    }
    return env;
  };
