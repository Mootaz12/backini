export const DATE_FORMAT = 'YYYY-MM-DD';
export const TIME_FORMAT = 'HH:mm:ss';
export const DATE_TIME_FORMAT = `${DATE_FORMAT} ${TIME_FORMAT}`;
export const MINUTE_FORMAT = `${DATE_FORMAT} HH:mm`;
export const RUN_FORMAT = `ddd ${MINUTE_FORMAT}`;

/** To read a time alone: today may skip an hour. */
export const DAY_WITHOUT_CLOCK_CHANGE = '2000-01-01';
