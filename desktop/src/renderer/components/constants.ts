export const HOURS = Array.from({ length: 24 }, (_, hour) =>
  String(hour).padStart(2, '0'),
);

/** Any other minute can be typed. */
export const MINUTES = Array.from({ length: 12 }, (_, index) =>
  String(index * 5).padStart(2, '0'),
);

/** H:mm or HH:mm, 24 hours. */
export const TIME_PATTERN = '([01]?[0-9]|2[0-3]):[0-5][0-9]';
