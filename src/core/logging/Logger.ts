import { LogEntry, LogLevel } from '../types';

/**
 * Structured Application Logger for Titanz Ambalaj.
 * Captures user actions, order confirmations, stock mutations, validation failures,
 * and serialization events. Outputs structured lines to console and exports `.log` files.
 *
 * @class SystemLogger
 */
export class SystemLogger {
  private entries: LogEntry[] = [];
  private readonly maxEntries: number;
  private readonly mirrorToConsole: boolean;

  /**
   * Creates a bounded structured logger instance.
   *
   * @param {LogEntry[]} [initialEntries=[]] - Seed or persisted historical log entries.
   * @param {number} [maxEntries=250] - Maximum retained entries in memory.
   * @param {boolean} [mirrorToConsole=true] - Whether to echo formatted lines to `console`.
   */
  constructor(initialEntries: LogEntry[] = [], maxEntries = 250, mirrorToConsole = true) {
    this.entries = [...initialEntries];
    this.maxEntries = maxEntries;
    this.mirrorToConsole = mirrorToConsole;
  }

  /**
   * Appends a structured log record at the specified severity level.
   *
   * @param {LogLevel} level - Severity (`INFO`, `WARN`, `ERROR`, or `AUDIT`).
   * @param {string} module - Logical subsystem name (e.g. `INVENTORY`, `ORDER`).
   * @param {string} action - Short action code (e.g. `ORDER_CONFIRMED`).
   * @param {string} message - Human-readable event description.
   * @param {Record<string, string | number | boolean>} [metadata] - Optional structured fields.
   * @returns {LogEntry} Newly recorded log entry.
   */
  public log(
    level: LogLevel,
    module: string,
    action: string,
    message: string,
    metadata?: Record<string, string | number | boolean>
  ): LogEntry {
    const entry: LogEntry = {
      id: `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      timestamp: new Date().toISOString(),
      level,
      module,
      action,
      message,
      metadata,
    };

    this.entries = [entry, ...this.entries].slice(0, this.maxEntries);

    if (this.mirrorToConsole) {
      const formatted = this.formatEntry(entry);
      if (level === LogLevel.ERROR) {
        console.error(formatted);
      } else if (level === LogLevel.WARN) {
        console.warn(formatted);
      } else {
        console.info(formatted);
      }
    }

    return entry;
  }

  /** Records an `INFO` log entry. */
  public info(
    module: string,
    action: string,
    message: string,
    metadata?: Record<string, string | number | boolean>
  ): LogEntry {
    return this.log(LogLevel.INFO, module, action, message, metadata);
  }

  /** Records a `WARN` log entry (e.g. low stock or validation warning). */
  public warn(
    module: string,
    action: string,
    message: string,
    metadata?: Record<string, string | number | boolean>
  ): LogEntry {
    return this.log(LogLevel.WARN, module, action, message, metadata);
  }

  /** Records an `ERROR` log entry. */
  public error(
    module: string,
    action: string,
    message: string,
    metadata?: Record<string, string | number | boolean>
  ): LogEntry {
    return this.log(LogLevel.ERROR, module, action, message, metadata);
  }

  /** Records an `AUDIT` trail entry for inventory or order transitions. */
  public audit(
    module: string,
    action: string,
    message: string,
    metadata?: Record<string, string | number | boolean>
  ): LogEntry {
    return this.log(LogLevel.AUDIT, module, action, message, metadata);
  }

  /** @returns {LogEntry[]} Defensive copy of all retained log entries (newest first). */
  public getEntries(): LogEntry[] {
    return [...this.entries];
  }

  /**
   * Replaces retained log entries (used when restoring a snapshot).
   * @param {LogEntry[]} entries - Restored log entries.
   */
  public replaceEntries(entries: LogEntry[]): void {
    this.entries = [...entries].slice(0, this.maxEntries);
  }

  /** Clears all log entries from memory. */
  public clear(): void {
    this.entries = [];
  }

  /**
   * Formats a single `LogEntry` into a single-line plain-text log record.
   *
   * @param {LogEntry} entry - Log entry to format.
   * @returns {string} Formatted text line.
   */
  public formatEntry(entry: LogEntry): string {
    const metaStr = entry.metadata ? ` | ${JSON.stringify(entry.metadata)}` : '';
    return `[${entry.timestamp}] [${entry.level}] [${entry.module}:${entry.action}] ${entry.message}${metaStr}`;
  }

  /**
   * Exports all entries in chronological order as a downloadable `.log` plain-text file.
   *
   * @returns {string} Multi-line `.log` file content.
   */
  public exportAsLogFile(): string {
    const header = [
      '# Titanz Ambalaj Structured System Log',
      `# Exported: ${new Date().toISOString()}`,
      `# Total Records: ${this.entries.length}`,
      '',
    ];
    const lines = [...this.entries].reverse().map((entry) => this.formatEntry(entry));
    return [...header, ...lines].join('\n');
  }
}
