import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import type { SqlExecutor, SqlRunResult, SqlStatement } from "../../src/lib/sql";

export class NodeSqliteExecutor implements SqlExecutor {
  private db: DatabaseSync;

  constructor(
    migrationsDir = path.resolve(import.meta.dirname, "../../migrations")
  ) {
    this.db = new DatabaseSync(":memory:");
    this.db.exec("PRAGMA foreign_keys = ON;");

    const files = ["0001_init.sql", "0002_seed.sql", "0003_production_auth.sql"];
    for (const file of files) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      this.db.exec(sql);
    }
  }

  close() {
    this.db.close();
  }

  async all<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    const stmt = this.db.prepare(sql);
    return stmt.all(...(params as SQLInputValue[])) as unknown as T[];
  }

  async get<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
    const stmt = this.db.prepare(sql);
    return stmt.get(...(params as SQLInputValue[])) as unknown as T | undefined;
  }

  async run(sql: string, params: unknown[] = []): Promise<SqlRunResult> {
    const stmt = this.db.prepare(sql);
    const res = stmt.run(...(params as SQLInputValue[]));
    return {
      changes: Number(res.changes),
      lastInsertRowid: Number(res.lastInsertRowid),
    };
  }

  async batch(statements: SqlStatement[]): Promise<void> {
    if (statements.length === 0) return;
    this.db.exec("BEGIN IMMEDIATE");
    try {
      for (const s of statements) {
        const res = this.db
          .prepare(s.sql)
          .run(...((s.params ?? []) as SQLInputValue[]));
        if (
          s.sql.trim().toUpperCase().startsWith("UPDATE PRODUCTS SET STOCK") &&
          Number(res.changes) === 0
        ) {
          throw new Error("Stock update failed");
        }
      }
      this.db.exec("COMMIT");
    } catch (err) {
      this.db.exec("ROLLBACK");
      throw err;
    }
  }
}
