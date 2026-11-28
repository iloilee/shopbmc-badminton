export interface SqlRunResult {
  changes: number;
  lastInsertRowid: number;
}

export interface SqlStatement {
  sql: string;
  params?: unknown[];
}

export interface SqlExecutor {
  all<T>(sql: string, params?: unknown[]): Promise<T[]>;
  get<T>(sql: string, params?: unknown[]): Promise<T | undefined>;
  run(sql: string, params?: unknown[]): Promise<SqlRunResult>;
  batch(statements: SqlStatement[]): Promise<void>;
}

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ meta?: { changes?: number; last_row_id?: number } }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  batch(statements: D1PreparedStatementLike[]): Promise<unknown[]>;
}

export class D1SqlExecutor implements SqlExecutor {
  constructor(private db: D1DatabaseLike) {}

  private bind(sql: string, params: unknown[] = []): D1PreparedStatementLike {
    const stmt = this.db.prepare(sql);
    return params.length > 0 ? stmt.bind(...params) : stmt;
  }

  async all<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    const res = await this.bind(sql, params).all<T>();
    return res.results ?? [];
  }

  async get<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
    const row = await this.bind(sql, params).first<T>();
    return row ?? undefined;
  }

  async run(sql: string, params: unknown[] = []): Promise<SqlRunResult> {
    const res = await this.bind(sql, params).run();
    return {
      changes: res.meta?.changes ?? 0,
      lastInsertRowid: res.meta?.last_row_id ?? 0,
    };
  }

  async batch(statements: SqlStatement[]): Promise<void> {
    if (statements.length === 0) return;
    const prepared = statements.map((s) => this.bind(s.sql, s.params ?? []));
    await this.db.batch(prepared);
  }
}
