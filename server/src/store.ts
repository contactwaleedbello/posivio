import { readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

const SAVE_AFTER_MS = 3_000;
const today = () => new Date().toISOString().slice(0, 10);

/**
 * One small JSON file, written a moment after its content changes.
 * Without a folder nothing is written, and a restart starts from nothing.
 */
export class JsonFile<T extends object> {
  /** What the file held when the server started. */
  readonly start: T | undefined;
  /** Whether what is here will survive a restart. */
  saved: boolean;
  private readonly file: string | undefined;
  private timer: NodeJS.Timeout | undefined;

  constructor(folder: string | undefined, name: string, private readonly content: () => T) {
    this.file = folder ? path.join(folder, name) : undefined;
    this.saved = !!this.file;
    this.start = this.read();
  }

  private read(): T | undefined {
    if (!this.file) return undefined;
    let text: string;
    try {
      text = readFileSync(this.file, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
      throw error; // the file is there but cannot be read: stop, rather than replace it with an empty one
    }
    try {
      return JSON.parse(text) as T;
    } catch {
      const aside = `${this.file}.damaged-${today()}`;
      renameSync(this.file, aside);
      console.error(`${this.file} is damaged. It is now ${aside}, and a new one was started.`);
      return undefined;
    }
  }

  changed(): void {
    if (!this.file || this.timer) return;
    this.timer = setTimeout(() => this.save(), SAVE_AFTER_MS);
    this.timer.unref();
  }

  /** Writes a whole new file, then swaps it in, so a crash cannot leave half of one. */
  save(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (!this.file) return;
    try {
      writeFileSync(`${this.file}.new`, JSON.stringify(this.content()), { mode: 0o600 });
      renameSync(`${this.file}.new`, this.file);
      this.saved = true;
    } catch (error) {
      if (this.saved) console.error(`${this.file} cannot be saved:`, error);
      this.saved = false;
    }
  }
}
