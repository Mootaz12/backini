/** Marks the route that a client uses before it is known. */
export const IS_PUBLIC = 'isPublic';

/** Marks a route that only an admin can use. */
export const ADMIN_ONLY = 'adminOnly';

export const IDENTITY = Symbol('identity');

/** "Last used" is not written more often. */
export const LAST_USED_STEP_MS = 60_000;

/** An expired token is remembered that long, to say so. */
export const EXPIRED_KEPT_DAYS = 1;
