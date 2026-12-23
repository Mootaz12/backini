/** Only what was edited, so a change made elsewhere isn't undone. */
export const changedFields = <T extends object>(
  values: T,
  before: T,
): Partial<T> =>
  Object.fromEntries(
    Object.entries(values).filter(
      ([key, value]) => value !== before[key as keyof T],
    ),
  ) as Partial<T>;
