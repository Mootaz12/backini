import type { AbstractDto } from '../dto/abstract.dto';

/** Sets the DTO an entity's `toDto()` builds. */
export const UseDto =
  (dtoClass: new (entity: never) => AbstractDto): ClassDecorator =>
  (entity) => {
    (entity.prototype as { dtoClass?: unknown }).dtoClass = dtoClass;
  };
