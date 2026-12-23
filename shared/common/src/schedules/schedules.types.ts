export interface Weekday {
  /** As in cron: 0 is Sunday. */
  day: number;
  name: string;
  label: string;
}

/** The simple kind of schedule. */
export interface DailySchedule {
  /** HH:mm */
  time: string;
  exceptDays: number[];
}
