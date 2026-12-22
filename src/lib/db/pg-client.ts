import {
  createAwsAuthClient,
  type CookieStoreAdapter,
} from "./pg-auth";
import {
  PgQueryBuilder,
  PgRpcBuilder,
  type AuthContext,
} from "./pg-query-builder";
import { createAwsStorageClient } from "./pg-storage";
import { SESSION_COOKIE_NAME, verifySessionToken } from "./session-jwt";

export function createAwsDbClient(options?: {
  cookies?: CookieStoreAdapter;
  serviceRole?: boolean;
}) {
  const isServiceRole = options?.serviceRole === true;
  const rawToken = options?.cookies?.get(SESSION_COOKIE_NAME)?.value;
  const session = rawToken ? verifySessionToken(rawToken) : null;

  const authContext: AuthContext = isServiceRole
    ? { role: "service_role", userId: null }
    : session
      ? { role: "authenticated", userId: session.sub }
      : { role: "anon", userId: null };

  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    from<T = any>(table: string) {
      return new PgQueryBuilder<T, T[]>(table, authContext);
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rpc<T = any>(fnName: string, args?: Record<string, unknown>) {
      return new PgRpcBuilder<T>(fnName, args, authContext);
    },
    auth: createAwsAuthClient(options?.cookies),
    storage: createAwsStorageClient(),
  };
}
