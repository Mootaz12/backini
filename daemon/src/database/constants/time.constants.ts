// SQLite's own default has no milliseconds.
export const NOW = () => "STRFTIME('%Y-%m-%d %H:%M:%f', 'now')";
