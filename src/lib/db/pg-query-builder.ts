import type { PoolClient } from "pg";
import { getDbPool } from "./pool";

export interface DbError {
  message: string;
  code?: string;
  details?: string | null;
  hint?: string | null;
}

export interface DbResponse<T = unknown> {
  data: T | null;
  error: DbError | null;
  count?: number | null;
  status?: number;
  statusText?: string;
}

export interface AuthContext {
  userId?: string | null;
  role?: "anon" | "authenticated" | "service_role";
}

interface ForeignKeyMeta {
  constraintName: string;
  fromTable: string;
  fromColumn: string;
  toTable: string;
  toColumn: string;
}

interface ColumnMeta {
  dataType: string;
  udtName: string;
}

interface SchemaCache {
  fks: ForeignKeyMeta[];
  primaryKeys: Map<string, string[]>;
  columns: Map<string, Map<string, ColumnMeta>>;
  rpcRetSet: Map<string, boolean>;
  loadedAt: number;
}

const SCHEMA_CACHE_TTL_MS = 5 * 60 * 1000;
let schemaCache: SchemaCache | null = null;
let schemaCachePromise: Promise<SchemaCache> | null = null;

async function getSchemaCache(): Promise<SchemaCache> {
  if (schemaCache && Date.now() - schemaCache.loadedAt < SCHEMA_CACHE_TTL_MS) {
    return schemaCache;
  }
  if (schemaCachePromise) return schemaCachePromise;

  schemaCachePromise = (async () => {
    const pool = getDbPool();

    const [fkRes, pkRes, colRes, rpcRes] = await Promise.all([
      pool.query<{
        constraint_name: string;
        from_table: string;
        from_column: string;
        to_table: string;
        to_column: string;
      }>(`
        SELECT
          tc.constraint_name,
          tc.table_name AS from_table,
          kcu.column_name AS from_column,
          ccu.table_name AS to_table,
          ccu.column_name AS to_column
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
        WHERE tc.constraint_type = 'FOREIGN KEY'
          AND tc.table_schema = 'public'
      `),
      pool.query<{ table_name: string; column_name: string }>(`
        SELECT tc.table_name, kcu.column_name
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        WHERE tc.constraint_type = 'PRIMARY KEY'
          AND tc.table_schema = 'public'
        ORDER BY kcu.ordinal_position
      `),
      pool.query<{
        table_name: string;
        column_name: string;
        data_type: string;
        udt_name: string;
      }>(`
        SELECT table_name, column_name, data_type, udt_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
      `),
      pool.query<{ proname: string; proretset: boolean }>(`
        SELECT p.proname, p.proretset
        FROM pg_catalog.pg_proc p
        JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
      `),
    ]);

    const fks: ForeignKeyMeta[] = fkRes.rows.map((r) => ({
      constraintName: r.constraint_name,
      fromTable: r.from_table,
      fromColumn: r.from_column,
      toTable: r.to_table,
      toColumn: r.to_column,
    }));

    const primaryKeys = new Map<string, string[]>();
    for (const r of pkRes.rows) {
      const list = primaryKeys.get(r.table_name) ?? [];
      list.push(r.column_name);
      primaryKeys.set(r.table_name, list);
    }

    const columns = new Map<string, Map<string, ColumnMeta>>();
    for (const r of colRes.rows) {
      let tableCols = columns.get(r.table_name);
      if (!tableCols) {
        tableCols = new Map();
        columns.set(r.table_name, tableCols);
      }
      tableCols.set(r.column_name, {
        dataType: r.data_type,
        udtName: r.udt_name,
      });
    }

    const rpcRetSet = new Map<string, boolean>();
    for (const r of rpcRes.rows) {
      rpcRetSet.set(r.proname, r.proretset);
    }

    const built: SchemaCache = {
      fks,
      primaryKeys,
      columns,
      rpcRetSet,
      loadedAt: Date.now(),
    };
    schemaCache = built;
    schemaCachePromise = null;
    return built;
  })().catch((err) => {
    schemaCachePromise = null;
    throw err;
  });

  return schemaCachePromise;
}

function quoteIdent(ident: string): string {
  const clean = ident.trim();
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(clean)) {
    throw new Error(`Invalid SQL identifier: "${ident}"`);
  }
  return `"${clean}"`;
}

function quoteTable(table: string): string {
  if (table.includes(".")) {
    const [schema, name] = table.split(".", 2);
    return `${quoteIdent(schema)}.${quoteIdent(name)}`;
  }
  return `"public".${quoteIdent(table)}`;
}

function buildColumnExpr(tableAlias: string, col: string): string {
  if (col.includes("->>") || col.includes("->")) {
    const parts = col.split(/(->?>)/);
    let expr = `${tableAlias}.${quoteIdent(parts[0])}`;
    for (let i = 1; i < parts.length; i += 2) {
      const op = parts[i];
      const key = parts[i + 1]?.replace(/^['"]|['"]$/g, "") ?? "";
      const escapedKey = key.replace(/'/g, "''");
      expr = `${expr}${op}'${escapedKey}'`;
    }
    return expr;
  }
  return `${tableAlias}.${quoteIdent(col)}`;
}

function serializeParamValue(
  table: string,
  col: string,
  value: unknown,
  cache: SchemaCache
): unknown {
  if (value === undefined) return null;
  if (value === null) return null;
  const colMeta = cache.columns.get(table)?.get(col);
  if (!colMeta) return value;

  if (colMeta.dataType === "jsonb" || colMeta.dataType === "json") {
    if (typeof value === "string") {
      try {
        JSON.parse(value);
        return value;
      } catch {
        return JSON.stringify(value);
      }
    }
    return JSON.stringify(value);
  }

  return value;
}

async function withDbClient<T>(
  auth: AuthContext,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const pool = getDbPool();
  const client = await pool.connect();
  try {
    if (auth.userId && auth.role !== "service_role") {
      await client.query("BEGIN");
      await client.query("SELECT set_config('app.current_user_id', $1, true)", [
        auth.userId,
      ]);
      const result = await fn(client);
      await client.query("COMMIT");
      return result;
    }
    return await fn(client);
  } catch (err) {
    if (auth.userId && auth.role !== "service_role") {
      await client.query("ROLLBACK").catch(() => {});
    }
    throw err;
  } finally {
    client.release();
  }
}

function mapPgError(err: unknown): DbError {
  const e = err as {
    message?: string;
    code?: string;
    detail?: string;
    hint?: string;
  };
  return {
    message: e?.message ?? "Database query failed",
    code: e?.code,
    details: e?.detail ?? null,
    hint: e?.hint ?? null,
  };
}

// ---------------------------------------------------------------------------
// Select Spec Parser (columns + nested relations)
// ---------------------------------------------------------------------------

interface SelectRelationNode {
  alias: string;
  relationName: string;
  fkHint: string | null;
  inner: boolean;
  children: SelectNode[];
}

interface SelectColumnNode {
  alias: string | null;
  column: string;
}

type SelectNode =
  | { kind: "wildcard" }
  | ({ kind: "column" } & SelectColumnNode)
  | ({ kind: "relation" } & SelectRelationNode);

function splitTopLevelCommas(input: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);

    if (ch === "," && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function parseSelectSpec(selectStr: string): SelectNode[] {
  const trimmed = selectStr.trim();
  if (!trimmed || trimmed === "*") return [{ kind: "wildcard" }];

  const tokens = splitTopLevelCommas(trimmed);
  const nodes: SelectNode[] = [];

  for (const token of tokens) {
    if (token === "*") {
      nodes.push({ kind: "wildcard" });
      continue;
    }

    const parenIdx = token.indexOf("(");
    if (parenIdx !== -1 && token.endsWith(")")) {
      const head = token.slice(0, parenIdx).trim();
      const innerStr = token.slice(parenIdx + 1, -1).trim();

      let alias: string | null = null;
      let targetPart = head;
      const colonIdx = head.indexOf(":");
      if (colonIdx !== -1) {
        alias = head.slice(0, colonIdx).trim();
        targetPart = head.slice(colonIdx + 1).trim();
      }

      const bangParts = targetPart.split("!");
      const relationName = bangParts[0].trim();
      let inner = false;
      let fkHint: string | null = null;
      for (let i = 1; i < bangParts.length; i++) {
        const mod = bangParts[i].trim();
        if (mod === "inner") inner = true;
        else if (mod !== "left") fkHint = mod;
      }

      nodes.push({
        kind: "relation",
        alias: alias ?? relationName,
        relationName,
        fkHint,
        inner,
        children: parseSelectSpec(innerStr),
      });
      continue;
    }

    const colonIdx = token.indexOf(":");
    if (colonIdx !== -1) {
      const alias = token.slice(0, colonIdx).trim();
      const column = token.slice(colonIdx + 1).trim();
      nodes.push({ kind: "column", alias, column });
    } else {
      nodes.push({ kind: "column", alias: null, column: token });
    }
  }

  return nodes;
}

function resolveRelationFk(
  baseTable: string,
  relName: string,
  fkHint: string | null,
  cache: SchemaCache
): {
  direction: "many-to-one" | "one-to-many";
  targetTable: string;
  baseCol: string;
  targetCol: string;
} | null {
  const candidates = cache.fks.filter((fk) => {
    const matchesManyToOne =
      fk.fromTable === baseTable && fk.toTable === relName;
    const matchesOneToMany =
      fk.toTable === baseTable && fk.fromTable === relName;
    if (!matchesManyToOne && !matchesOneToMany) return false;
    if (fkHint) {
      return (
        fk.constraintName === fkHint ||
        fk.fromColumn === fkHint ||
        fk.toColumn === fkHint
      );
    }
    return true;
  });

  if (candidates.length === 0) return null;
  const fk = candidates[0];
  if (fk.fromTable === baseTable && fk.toTable === relName) {
    return {
      direction: "many-to-one",
      targetTable: fk.toTable,
      baseCol: fk.fromColumn,
      targetCol: fk.toColumn,
    };
  }
  return {
    direction: "one-to-many",
    targetTable: fk.fromTable,
    baseCol: fk.toColumn,
    targetCol: fk.fromColumn,
  };
}

function buildSelectProjection(
  table: string,
  alias: string,
  nodes: SelectNode[],
  cache: SchemaCache,
  depth = 0
): { selectSql: string; innerExistsClauses: string[] } {
  const innerExistsClauses: string[] = [];
  const selectParts: string[] = [];
  const hasWildcard = nodes.some((n) => n.kind === "wildcard");

  if (hasWildcard) {
    selectParts.push(`${alias}.*`);
  }

  for (const node of nodes) {
    if (node.kind === "wildcard") continue;
    if (node.kind === "column") {
      const colExpr = buildColumnExpr(alias, node.column);
      const outAlias = quoteIdent(node.alias ?? node.column);
      selectParts.push(`${colExpr} AS ${outAlias}`);
      continue;
    }

    const fk = resolveRelationFk(
      table,
      node.relationName,
      node.fkHint,
      cache
    );
    if (!fk) {
      selectParts.push(`NULL::json AS ${quoteIdent(node.alias)}`);
      continue;
    }

    const subAlias = `rel_${depth}_${selectParts.length}`;
    const childProj = buildSelectProjection(
      fk.targetTable,
      subAlias,
      node.children,
      cache,
      depth + 1
    );

    const joinCond = `${subAlias}.${quoteIdent(fk.targetCol)} = ${alias}.${quoteIdent(fk.baseCol)}`;
    const extraInner =
      childProj.innerExistsClauses.length > 0
        ? ` AND ${childProj.innerExistsClauses.join(" AND ")}`
        : "";

    if (fk.direction === "many-to-one") {
      selectParts.push(
        `(SELECT row_to_json(${subAlias}_row) FROM (SELECT ${childProj.selectSql} FROM ${quoteTable(fk.targetTable)} ${subAlias} WHERE ${joinCond}${extraInner} LIMIT 1) ${subAlias}_row) AS ${quoteIdent(node.alias)}`
      );
      if (node.inner) {
        innerExistsClauses.push(
          `EXISTS (SELECT 1 FROM ${quoteTable(fk.targetTable)} ${subAlias} WHERE ${joinCond}${extraInner})`
        );
      }
    } else {
      selectParts.push(
        `COALESCE((SELECT json_agg(row_to_json(${subAlias}_row)) FROM (SELECT ${childProj.selectSql} FROM ${quoteTable(fk.targetTable)} ${subAlias} WHERE ${joinCond}${extraInner}) ${subAlias}_row), '[]'::json) AS ${quoteIdent(node.alias)}`
      );
      if (node.inner) {
        innerExistsClauses.push(
          `EXISTS (SELECT 1 FROM ${quoteTable(fk.targetTable)} ${subAlias} WHERE ${joinCond}${extraInner})`
        );
      }
    }
  }

  return {
    selectSql: selectParts.join(", "),
    innerExistsClauses,
  };
}

// ---------------------------------------------------------------------------
// Filter Builder
// ---------------------------------------------------------------------------

type FilterOp =
  | { kind: "simple"; column: string; op: string; value: unknown }
  | { kind: "in"; column: string; values: unknown[] }
  | { kind: "is"; column: string; value: null | boolean }
  | { kind: "not"; column: string; op: string; value: unknown }
  | { kind: "or"; expr: string; referencedTable?: string };

function parseOrConditionList(expr: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let cur = "";
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) {
      if (cur.trim()) parts.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function parsePostgrestPrimitive(raw: string): unknown {
  if (raw === "null") return null;
  if (raw === "true") return true;
  if (raw === "false") return false;
  if (raw.startsWith('"') && raw.endsWith('"')) return raw.slice(1, -1);
  return raw;
}

function compileOrExpr(
  expr: string,
  table: string,
  tableAlias: string,
  params: unknown[],
  cache: SchemaCache,
  combinator: "OR" | "AND" = "OR"
): string {
  const items = parseOrConditionList(expr);
  const compiled: string[] = [];

  for (const item of items) {
    if (item.startsWith("and(") && item.endsWith(")")) {
      compiled.push(
        `(${compileOrExpr(item.slice(4, -1), table, tableAlias, params, cache, "AND")})`
      );
      continue;
    }
    if (item.startsWith("or(") && item.endsWith(")")) {
      compiled.push(
        `(${compileOrExpr(item.slice(3, -1), table, tableAlias, params, cache, "OR")})`
      );
      continue;
    }

    const dot1 = item.indexOf(".");
    if (dot1 === -1) continue;
    const col = item.slice(0, dot1);
    const rest = item.slice(dot1 + 1);
    const dot2 = rest.indexOf(".");
    if (dot2 === -1) continue;
    const op = rest.slice(0, dot2);
    const rawVal = rest.slice(dot2 + 1);

    compiled.push(
      compileSingleCondition(
        table,
        tableAlias,
        col,
        op,
        parsePostgrestPrimitive(rawVal),
        params,
        cache
      )
    );
  }

  if (compiled.length === 0) return "TRUE";
  return `(${compiled.join(` ${combinator} `)})`;
}

function compileSingleCondition(
  table: string,
  tableAlias: string,
  column: string,
  op: string,
  value: unknown,
  params: unknown[],
  cache: SchemaCache
): string {
  if (column.includes(".") && !column.includes("->")) {
    const [relName, relCol] = column.split(".", 2);
    const fk = resolveRelationFk(table, relName, null, cache);
    if (fk) {
      const subAlias = `flt_${relName}`;
      const cond = compileSingleCondition(
        fk.targetTable,
        subAlias,
        relCol,
        op,
        value,
        params,
        cache
      );
      return `EXISTS (SELECT 1 FROM ${quoteTable(fk.targetTable)} ${subAlias} WHERE ${subAlias}.${quoteIdent(fk.targetCol)} = ${tableAlias}.${quoteIdent(fk.baseCol)} AND ${cond})`;
    }
  }

  const colExpr = buildColumnExpr(tableAlias, column);

  switch (op) {
    case "eq": {
      if (value === null) return `${colExpr} IS NULL`;
      params.push(serializeParamValue(table, column, value, cache));
      return `${colExpr} = $${params.length}`;
    }
    case "neq": {
      if (value === null) return `${colExpr} IS NOT NULL`;
      params.push(serializeParamValue(table, column, value, cache));
      return `${colExpr} <> $${params.length}`;
    }
    case "gt": {
      params.push(serializeParamValue(table, column, value, cache));
      return `${colExpr} > $${params.length}`;
    }
    case "gte": {
      params.push(serializeParamValue(table, column, value, cache));
      return `${colExpr} >= $${params.length}`;
    }
    case "lt": {
      params.push(serializeParamValue(table, column, value, cache));
      return `${colExpr} < $${params.length}`;
    }
    case "lte": {
      params.push(serializeParamValue(table, column, value, cache));
      return `${colExpr} <= $${params.length}`;
    }
    case "like": {
      params.push(String(value ?? ""));
      return `${colExpr} LIKE $${params.length}`;
    }
    case "ilike": {
      params.push(String(value ?? ""));
      return `${colExpr} ILIKE $${params.length}`;
    }
    case "is": {
      if (value === null) return `${colExpr} IS NULL`;
      if (value === true) return `${colExpr} IS TRUE`;
      if (value === false) return `${colExpr} IS FALSE`;
      params.push(value);
      return `${colExpr} IS NOT DISTINCT FROM $${params.length}`;
    }
    case "in": {
      let arr: unknown[];
      if (Array.isArray(value)) {
        arr = value;
      } else if (typeof value === "string" && value.startsWith("(") && value.endsWith(")")) {
        arr = value
          .slice(1, -1)
          .split(",")
          .map((s) => parsePostgrestPrimitive(s.trim()))
          .filter((v) => v !== "");
      } else {
        arr = [value];
      }
      if (arr.length === 0) return "FALSE";
      const placeholders: string[] = [];
      for (const item of arr) {
        params.push(item);
        placeholders.push(`$${params.length}`);
      }
      return `${colExpr} IN (${placeholders.join(", ")})`;
    }
    case "cs":
    case "contains": {
      params.push(serializeParamValue(table, column, value, cache));
      return `${colExpr} @> $${params.length}`;
    }
    case "cd":
    case "containedBy": {
      params.push(serializeParamValue(table, column, value, cache));
      return `${colExpr} <@ $${params.length}`;
    }
    case "ov":
    case "overlaps": {
      params.push(value);
      return `${colExpr} && $${params.length}`;
    }
    default: {
      params.push(value);
      return `${colExpr} = $${params.length}`;
    }
  }
}

function compileFilters(
  filters: FilterOp[],
  table: string,
  tableAlias: string,
  params: unknown[],
  cache: SchemaCache,
  extraWhereClauses: string[] = []
): string {
  const clauses: string[] = [...extraWhereClauses];

  for (const f of filters) {
    if (f.kind === "simple") {
      clauses.push(
        compileSingleCondition(
          table,
          tableAlias,
          f.column,
          f.op,
          f.value,
          params,
          cache
        )
      );
    } else if (f.kind === "in") {
      clauses.push(
        compileSingleCondition(
          table,
          tableAlias,
          f.column,
          "in",
          f.values,
          params,
          cache
        )
      );
    } else if (f.kind === "is") {
      clauses.push(
        compileSingleCondition(
          table,
          tableAlias,
          f.column,
          "is",
          f.value,
          params,
          cache
        )
      );
    } else if (f.kind === "not") {
      const inner = compileSingleCondition(
        table,
        tableAlias,
        f.column,
        f.op,
        f.value,
        params,
        cache
      );
      clauses.push(`NOT (${inner})`);
    } else if (f.kind === "or") {
      clauses.push(compileOrExpr(f.expr, table, tableAlias, params, cache, "OR"));
    }
  }

  return clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
}

// ---------------------------------------------------------------------------
// Query Builder
// ---------------------------------------------------------------------------

interface OrderSpec {
  column: string;
  ascending: boolean;
  nullsFirst?: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class PgQueryBuilder<Row = any, Result = Row[]>
  implements PromiseLike<DbResponse<Result>>
{
  private mode: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  private selectSpec = "*";
  private returnSelect = false;
  private countMode: "exact" | "planned" | "estimated" | null = null;
  private headOnly = false;
  private payload: unknown = null;
  private upsertOptions: {
    onConflict?: string;
    ignoreDuplicates?: boolean;
  } = {};
  private filters: FilterOp[] = [];
  private orders: OrderSpec[] = [];
  private limitVal: number | null = null;
  private offsetVal: number | null = null;
  private cardinality: "many" | "single" | "maybeSingle" = "many";

  constructor(
    private readonly table: string,
    private readonly auth: AuthContext
  ) {}

  select(
    columns = "*",
    options?: {
      count?: "exact" | "planned" | "estimated";
      head?: boolean;
    }
  ): this {
    if (this.mode === "select") {
      this.selectSpec = columns;
    } else {
      this.returnSelect = true;
      this.selectSpec = columns;
    }
    if (options?.count) this.countMode = options.count;
    if (options?.head) this.headOnly = true;
    return this;
  }

  insert(values: Record<string, unknown> | Record<string, unknown>[]): this {
    this.mode = "insert";
    this.payload = values;
    return this;
  }

  update(values: Record<string, unknown>): this {
    this.mode = "update";
    this.payload = values;
    return this;
  }

  upsert(
    values: Record<string, unknown> | Record<string, unknown>[],
    options?: { onConflict?: string; ignoreDuplicates?: boolean }
  ): this {
    this.mode = "upsert";
    this.payload = values;
    this.upsertOptions = options ?? {};
    return this;
  }

  delete(): this {
    this.mode = "delete";
    return this;
  }

  eq(column: string, value: unknown): this {
    this.filters.push({ kind: "simple", column, op: "eq", value });
    return this;
  }

  neq(column: string, value: unknown): this {
    this.filters.push({ kind: "simple", column, op: "neq", value });
    return this;
  }

  gt(column: string, value: unknown): this {
    this.filters.push({ kind: "simple", column, op: "gt", value });
    return this;
  }

  gte(column: string, value: unknown): this {
    this.filters.push({ kind: "simple", column, op: "gte", value });
    return this;
  }

  lt(column: string, value: unknown): this {
    this.filters.push({ kind: "simple", column, op: "lt", value });
    return this;
  }

  lte(column: string, value: unknown): this {
    this.filters.push({ kind: "simple", column, op: "lte", value });
    return this;
  }

  like(column: string, pattern: string): this {
    this.filters.push({ kind: "simple", column, op: "like", value: pattern });
    return this;
  }

  ilike(column: string, pattern: string): this {
    this.filters.push({ kind: "simple", column, op: "ilike", value: pattern });
    return this;
  }

  is(column: string, value: null | boolean): this {
    this.filters.push({ kind: "is", column, value });
    return this;
  }

  in(column: string, values: unknown[]): this {
    this.filters.push({ kind: "in", column, values });
    return this;
  }

  contains(column: string, value: unknown): this {
    this.filters.push({ kind: "simple", column, op: "contains", value });
    return this;
  }

  containedBy(column: string, value: unknown): this {
    this.filters.push({ kind: "simple", column, op: "containedBy", value });
    return this;
  }

  overlaps(column: string, value: unknown): this {
    this.filters.push({ kind: "simple", column, op: "overlaps", value });
    return this;
  }

  not(column: string, operator: string, value: unknown): this {
    this.filters.push({ kind: "not", column, op: operator, value });
    return this;
  }

  filter(column: string, operator: string, value: unknown): this {
    this.filters.push({ kind: "simple", column, op: operator, value });
    return this;
  }

  or(filters: string, options?: { referencedTable?: string }): this {
    this.filters.push({
      kind: "or",
      expr: filters,
      referencedTable: options?.referencedTable,
    });
    return this;
  }

  order(
    column: string,
    options?: {
      ascending?: boolean;
      nullsFirst?: boolean;
      referencedTable?: string;
    }
  ): this {
    this.orders.push({
      column,
      ascending: options?.ascending ?? true,
      nullsFirst: options?.nullsFirst,
    });
    return this;
  }

  limit(count: number): this {
    this.limitVal = count;
    return this;
  }

  range(from: number, to: number): this {
    this.offsetVal = Math.max(0, from);
    this.limitVal = Math.max(0, to - from + 1);
    return this;
  }

  single(): PgQueryBuilder<Row, Row> {
    this.cardinality = "single";
    return this as unknown as PgQueryBuilder<Row, Row>;
  }

  maybeSingle(): PgQueryBuilder<Row, Row | null> {
    this.cardinality = "maybeSingle";
    return this as unknown as PgQueryBuilder<Row, Row | null>;
  }

  then<TResult1 = DbResponse<Result>, TResult2 = never>(
    onfulfilled?:
      | ((value: DbResponse<Result>) => TResult1 | PromiseLike<TResult1>)
      | null,
    onrejected?:
      | ((reason: unknown) => TResult2 | PromiseLike<TResult2>)
      | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  private finalizeRows(
    rows: Record<string, unknown>[],
    count: number | null
  ): DbResponse<Result> {
    if (this.cardinality === "single") {
      if (rows.length !== 1) {
        return {
          data: null,
          count,
          error: {
            code: "PGRST116",
            message: `JSON object requested, multiple (or no) rows returned (got ${rows.length})`,
          },
        };
      }
      return { data: rows[0] as unknown as Result, count, error: null };
    }

    if (this.cardinality === "maybeSingle") {
      if (rows.length > 1) {
        return {
          data: null,
          count,
          error: {
            code: "PGRST116",
            message: `JSON object requested, multiple rows returned (got ${rows.length})`,
          },
        };
      }
      return {
        data: (rows[0] ?? null) as unknown as Result | null,
        count,
        error: null,
      };
    }

    return { data: rows as unknown as Result, count, error: null };
  }

  private async execute(): Promise<DbResponse<Result>> {
    try {
      const cache = await getSchemaCache();
      return await withDbClient(this.auth, async (client) => {
        if (this.mode === "select") {
          return this.executeSelect(client, cache);
        }
        if (this.mode === "insert") {
          return this.executeInsert(client, cache, false);
        }
        if (this.mode === "upsert") {
          return this.executeInsert(client, cache, true);
        }
        if (this.mode === "update") {
          return this.executeUpdate(client, cache);
        }
        return this.executeDelete(client, cache);
      });
    } catch (err) {
      return { data: null, error: mapPgError(err), count: null };
    }
  }

  private async executeSelect(
    client: PoolClient,
    cache: SchemaCache
  ): Promise<DbResponse<Result>> {
    const alias = "base";
    const nodes = parseSelectSpec(this.selectSpec);
    const proj = buildSelectProjection(this.table, alias, nodes, cache);
    const params: unknown[] = [];
    const whereSql = compileFilters(
      this.filters,
      this.table,
      alias,
      params,
      cache,
      proj.innerExistsClauses
    );

    if (this.headOnly) {
      const countSql = `SELECT COUNT(*)::int AS __count FROM ${quoteTable(this.table)} ${alias} ${whereSql}`;
      const res = await client.query<{ __count: number }>(countSql, params);
      return {
        data: null,
        count: res.rows[0]?.__count ?? 0,
        error: null,
      };
    }

    const orderParts = this.orders.map((o) => {
      const dir = o.ascending ? "ASC" : "DESC";
      const nulls =
        o.nullsFirst === undefined
          ? ""
          : o.nullsFirst
            ? " NULLS FIRST"
            : " NULLS LAST";
      return `${buildColumnExpr(alias, o.column)} ${dir}${nulls}`;
    });
    const orderSql =
      orderParts.length > 0 ? `ORDER BY ${orderParts.join(", ")}` : "";
    const limitSql =
      this.limitVal !== null ? `LIMIT ${Math.max(0, this.limitVal)}` : "";
    const offsetSql =
      this.offsetVal !== null ? `OFFSET ${Math.max(0, this.offsetVal)}` : "";

    const countCol =
      this.countMode !== null
        ? `, COUNT(*) OVER()::int AS "__pdr_total_count"`
        : "";

    const sql = `SELECT ${proj.selectSql}${countCol} FROM ${quoteTable(this.table)} ${alias} ${whereSql} ${orderSql} ${limitSql} ${offsetSql}`;
    const res = await client.query<Record<string, unknown>>(sql, params);

    let totalCount: number | null = null;
    if (this.countMode !== null) {
      if (res.rows.length > 0) {
        totalCount = Number(res.rows[0]["__pdr_total_count"] ?? 0);
        for (const r of res.rows) {
          delete r["__pdr_total_count"];
        }
      } else {
        const cRes = await client.query<{ __count: number }>(
          `SELECT COUNT(*)::int AS __count FROM ${quoteTable(this.table)} ${alias} ${whereSql}`,
          params
        );
        totalCount = cRes.rows[0]?.__count ?? 0;
      }
    }

    return this.finalizeRows(res.rows, totalCount);
  }

  private async executeInsert(
    client: PoolClient,
    cache: SchemaCache,
    isUpsert: boolean
  ): Promise<DbResponse<Result>> {
    const rowsInput = Array.isArray(this.payload)
      ? (this.payload as Record<string, unknown>[])
      : [this.payload as Record<string, unknown>];

    if (rowsInput.length === 0) {
      return this.finalizeRows([], null);
    }

    const colSet = new Set<string>();
    for (const row of rowsInput) {
      for (const [k, v] of Object.entries(row)) {
        if (v !== undefined) colSet.add(k);
      }
    }
    const cols = Array.from(colSet);
    if (cols.length === 0) {
      const sql = `INSERT INTO ${quoteTable(this.table)} DEFAULT VALUES ${
        this.returnSelect ? "RETURNING *" : ""
      }`;
      const res = await client.query<Record<string, unknown>>(sql);
      return this.returnSelect
        ? this.finalizeRows(res.rows, null)
        : ({ data: null, error: null } as DbResponse<Result>);
    }

    const params: unknown[] = [];
    const valuesTuples: string[] = [];
    for (const row of rowsInput) {
      const placeholders: string[] = [];
      for (const col of cols) {
        if (row[col] === undefined) {
          placeholders.push("DEFAULT");
        } else {
          params.push(serializeParamValue(this.table, col, row[col], cache));
          placeholders.push(`$${params.length}`);
        }
      }
      valuesTuples.push(`(${placeholders.join(", ")})`);
    }

    const colsSql = cols.map(quoteIdent).join(", ");
    let conflictSql = "";
    if (isUpsert) {
      const conflictCols = this.upsertOptions.onConflict
        ? this.upsertOptions.onConflict
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : cache.primaryKeys.get(this.table) ?? ["id"];

      const conflictTarget = conflictCols.map(quoteIdent).join(", ");
      if (this.upsertOptions.ignoreDuplicates) {
        conflictSql = `ON CONFLICT (${conflictTarget}) DO NOTHING`;
      } else {
        const updateCols = cols.filter((c) => !conflictCols.includes(c));
        if (updateCols.length > 0) {
          const updates = updateCols
            .map((c) => `${quoteIdent(c)} = EXCLUDED.${quoteIdent(c)}`)
            .join(", ");
          conflictSql = `ON CONFLICT (${conflictTarget}) DO UPDATE SET ${updates}`;
        } else {
          conflictSql = `ON CONFLICT (${conflictTarget}) DO NOTHING`;
        }
      }
    }

    const returningSql = this.returnSelect ? "RETURNING *" : "";
    const sql = `INSERT INTO ${quoteTable(this.table)} (${colsSql}) VALUES ${valuesTuples.join(", ")} ${conflictSql} ${returningSql}`;
    const res = await client.query<Record<string, unknown>>(sql, params);

    if (!this.returnSelect) {
      return { data: null, error: null };
    }

    return this.finalizeRows(res.rows, null);
  }

  private async executeUpdate(
    client: PoolClient,
    cache: SchemaCache
  ): Promise<DbResponse<Result>> {
    const patch = (this.payload ?? {}) as Record<string, unknown>;
    const entries = Object.entries(patch).filter(([, v]) => v !== undefined);
    if (entries.length === 0) {
      return { data: null, error: null };
    }

    const params: unknown[] = [];
    const setClauses: string[] = [];
    for (const [col, val] of entries) {
      params.push(serializeParamValue(this.table, col, val, cache));
      setClauses.push(`${quoteIdent(col)} = $${params.length}`);
    }

    const alias = "base";
    const whereSql = compileFilters(
      this.filters,
      this.table,
      alias,
      params,
      cache
    );
    const returningSql = this.returnSelect ? `RETURNING ${alias}.*` : "";
    const sql = `UPDATE ${quoteTable(this.table)} ${alias} SET ${setClauses.join(", ")} ${whereSql} ${returningSql}`;
    const res = await client.query<Record<string, unknown>>(sql, params);

    if (!this.returnSelect) {
      return { data: null, error: null };
    }
    return this.finalizeRows(res.rows, null);
  }

  private async executeDelete(
    client: PoolClient,
    cache: SchemaCache
  ): Promise<DbResponse<Result>> {
    const alias = "base";
    const params: unknown[] = [];
    const whereSql = compileFilters(
      this.filters,
      this.table,
      alias,
      params,
      cache
    );
    const returningSql = this.returnSelect ? `RETURNING ${alias}.*` : "";
    const sql = `DELETE FROM ${quoteTable(this.table)} ${alias} ${whereSql} ${returningSql}`;
    const res = await client.query<Record<string, unknown>>(sql, params);

    if (!this.returnSelect) {
      return { data: null, error: null };
    }
    return this.finalizeRows(res.rows, null);
  }
}

// ---------------------------------------------------------------------------
// RPC Builder
// ---------------------------------------------------------------------------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class PgRpcBuilder<T = any> implements PromiseLike<DbResponse<T>> {
  private cardinality: "auto" | "single" | "maybeSingle" = "auto";

  constructor(
    private readonly fnName: string,
    private readonly args: Record<string, unknown> | undefined,
    private readonly auth: AuthContext
  ) {}

  single(): this {
    this.cardinality = "single";
    return this;
  }

  maybeSingle(): this {
    this.cardinality = "maybeSingle";
    return this;
  }

  then<TResult1 = DbResponse<T>, TResult2 = never>(
    onfulfilled?:
      | ((value: DbResponse<T>) => TResult1 | PromiseLike<TResult1>)
      | null,
    onrejected?:
      | ((reason: unknown) => TResult2 | PromiseLike<TResult2>)
      | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  private async execute(): Promise<DbResponse<T>> {
    try {
      const cache = await getSchemaCache();
      const entries = Object.entries(this.args ?? {}).filter(
        ([, v]) => v !== undefined
      );
      const params: unknown[] = [];
      const argExprs = entries.map(([key, val]) => {
        if (val !== null && typeof val === "object" && !Array.isArray(val)) {
          params.push(JSON.stringify(val));
        } else {
          params.push(val);
        }
        return `${quoteIdent(key)} := $${params.length}`;
      });

      const callSql = `"public".${quoteIdent(this.fnName)}(${argExprs.join(", ")})`;
      const isSet = cache.rpcRetSet.get(this.fnName) ?? false;

      return await withDbClient(this.auth, async (client) => {
        if (isSet) {
          const res = await client.query<Record<string, unknown>>(
            `SELECT * FROM ${callSql}`,
            params
          );
          if (this.cardinality === "single") {
            if (res.rows.length !== 1) {
              return {
                data: null,
                error: {
                  code: "PGRST116",
                  message: `Expected 1 row from RPC ${this.fnName}, got ${res.rows.length}`,
                },
              };
            }
            return { data: res.rows[0] as unknown as T, error: null };
          }
          if (this.cardinality === "maybeSingle") {
            return {
              data: (res.rows[0] ?? null) as unknown as T | null,
              error: null,
            };
          }
          return { data: res.rows as unknown as T, error: null };
        }

        const res = await client.query<Record<string, unknown>>(
          `SELECT ${callSql} AS __rpc_result`,
          params
        );
        const val = res.rows[0]?.["__rpc_result"] ?? null;
        return { data: val as T, error: null };
      });
    } catch (err) {
      return { data: null, error: mapPgError(err) };
    }
  }
}
