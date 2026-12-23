/** What the user was already told, kept between runs of the app. */
export interface AlertsState {
  /** When the last failure reported happened. */
  since: string;
  /** The ids reported since then. */
  reported: string[];
}

export interface FailureAlert {
  title: string;
  body: string;
}
