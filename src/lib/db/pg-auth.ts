import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { getDbPool } from "./pool";
import {
  OAUTH_STATE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  signSessionToken,
  signToken,
  verifySessionToken,
  verifyToken,
} from "./session-jwt";

export interface CookieStoreAdapter {
  get(name: string): { value: string } | undefined;
  set?(
    name: string,
    value: string,
    options?: {
      httpOnly?: boolean;
      sameSite?: "lax" | "strict" | "none";
      secure?: boolean;
      path?: string;
      maxAge?: number;
    }
  ): void;
  delete?(name: string): void;
}

export interface AuthUser {
  id: string;
  email: string;
  email_confirmed_at: string | null;
  user_metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface AuthSession {
  access_token: string;
  token_type: "bearer";
  user: AuthUser;
}

interface DbAuthUserRow {
  id: string;
  email: string;
  encrypted_password: string | null;
  raw_user_meta_data: Record<string, unknown> | null;
  email_confirmed_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

function toAuthUser(row: DbAuthUserRow): AuthUser {
  return {
    id: row.id,
    email: row.email,
    email_confirmed_at: row.email_confirmed_at
      ? new Date(row.email_confirmed_at).toISOString()
      : null,
    user_metadata: row.raw_user_meta_data ?? {},
    created_at: new Date(row.created_at).toISOString(),
    updated_at: new Date(row.updated_at).toISOString(),
  };
}

function setSessionCookie(
  cookies: CookieStoreAdapter | undefined,
  user: AuthUser
): string {
  const token = signSessionToken(user.id, user.email);
  try {
    cookies?.set?.(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  } catch {
    // Ignore when called inside a read-only Server Component render
  }
  return token;
}

async function sendAuthEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  const from =
    process.env.EMAIL_FROM || "Pan de Rey <no-reply@panderey.cl>";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function createAwsAuthClient(cookies?: CookieStoreAdapter) {
  const pool = getDbPool();

  return {
    async getUser(): Promise<{
      data: { user: AuthUser | null };
      error: { message: string } | null;
    }> {
      const raw = cookies?.get(SESSION_COOKIE_NAME)?.value;
      const payload = verifySessionToken(raw);
      if (!payload) {
        return { data: { user: null }, error: null };
      }

      try {
        const { rows } = await pool.query<DbAuthUserRow>(
          `SELECT id, email, encrypted_password, raw_user_meta_data, email_confirmed_at, created_at, updated_at
           FROM auth.users WHERE id = $1 LIMIT 1`,
          [payload.sub]
        );
        if (rows.length === 0) {
          return { data: { user: null }, error: null };
        }
        return { data: { user: toAuthUser(rows[0]) }, error: null };
      } catch (err) {
        return {
          data: { user: null },
          error: { message: (err as Error).message },
        };
      }
    },

    async getSession(): Promise<{
      data: { session: AuthSession | null };
      error: { message: string } | null;
    }> {
      const raw = cookies?.get(SESSION_COOKIE_NAME)?.value;
      if (!raw) return { data: { session: null }, error: null };
      const { data, error } = await this.getUser();
      if (error || !data.user) {
        return { data: { session: null }, error };
      }
      return {
        data: {
          session: {
            access_token: raw,
            token_type: "bearer",
            user: data.user,
          },
        },
        error: null,
      };
    },

    async signInWithPassword(credentials: {
      email: string;
      password: string;
    }): Promise<{
      data: { user: AuthUser | null; session: AuthSession | null };
      error: { message: string; code?: string } | null;
    }> {
      const email = credentials.email.trim().toLowerCase();
      const { rows } = await pool.query<DbAuthUserRow>(
        `SELECT id, email, encrypted_password, raw_user_meta_data, email_confirmed_at, created_at, updated_at
         FROM auth.users WHERE lower(email) = $1 LIMIT 1`,
        [email]
      );

      if (rows.length === 0 || !rows[0].encrypted_password) {
        return {
          data: { user: null, session: null },
          error: {
            message: "Invalid login credentials",
            code: "invalid_credentials",
          },
        };
      }

      const ok = await bcrypt.compare(
        credentials.password,
        rows[0].encrypted_password
      );
      if (!ok) {
        return {
          data: { user: null, session: null },
          error: {
            message: "Invalid login credentials",
            code: "invalid_credentials",
          },
        };
      }

      const { rows: profRows } = await pool.query<{
        is_active: boolean;
        anonymized_at: string | null;
      }>(
        `SELECT is_active, anonymized_at FROM public.profiles WHERE id = $1 LIMIT 1`,
        [rows[0].id]
      );
      if (
        profRows.length > 0 &&
        (profRows[0].is_active === false || profRows[0].anonymized_at !== null)
      ) {
        return {
          data: { user: null, session: null },
          error: {
            message: "Invalid login credentials",
            code: "account_disabled",
          },
        };
      }

      const user = toAuthUser(rows[0]);
      const token = setSessionCookie(cookies, user);
      return {
        data: {
          user,
          session: { access_token: token, token_type: "bearer", user },
        },
        error: null,
      };
    },

    async signUp(params: {
      email: string;
      password: string;
      options?: {
        emailRedirectTo?: string;
        data?: Record<string, unknown>;
      };
    }): Promise<{
      data: { user: AuthUser | null; session: AuthSession | null };
      error: { message: string; code?: string } | null;
    }> {
      const email = params.email.trim().toLowerCase();
      const existing = await pool.query<{ id: string }>(
        `SELECT id FROM auth.users WHERE lower(email) = $1 LIMIT 1`,
        [email]
      );
      if (existing.rows.length > 0) {
        return {
          data: { user: null, session: null },
          error: {
            message: "User already registered",
            code: "user_already_exists",
          },
        };
      }

      const hash = await bcrypt.hash(params.password, 12);
      const metadata = params.options?.data ?? {};
      const { rows } = await pool.query<DbAuthUserRow>(
        `INSERT INTO auth.users (email, encrypted_password, raw_user_meta_data, email_confirmed_at)
         VALUES ($1, $2, $3::jsonb, now())
         RETURNING id, email, encrypted_password, raw_user_meta_data, email_confirmed_at, created_at, updated_at`,
        [email, hash, JSON.stringify(metadata)]
      );

      const user = toAuthUser(rows[0]);
      const token = setSessionCookie(cookies, user);
      return {
        data: {
          user,
          session: { access_token: token, token_type: "bearer", user },
        },
        error: null,
      };
    },

    async signOut(): Promise<{ error: null }> {
      try {
        cookies?.delete?.(SESSION_COOKIE_NAME);
        cookies?.set?.(SESSION_COOKIE_NAME, "", {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 0,
        });
      } catch {
        // Ignore in read-only contexts
      }
      return { error: null };
    },

    async signInWithOAuth(params: {
      provider: string;
      options?: { redirectTo?: string };
    }): Promise<{
      data: { provider: string; url: string | null };
      error: { message: string } | null;
    }> {
      if (params.provider !== "google") {
        return {
          data: { provider: params.provider, url: null },
          error: { message: `Unsupported OAuth provider: ${params.provider}` },
        };
      }

      const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
      if (!clientId) {
        return {
          data: { provider: "google", url: null },
          error: {
            message:
              "Google OAuth no está configurado aún (falta GOOGLE_CLIENT_ID).",
          },
        };
      }

      const redirectUri =
        params.options?.redirectTo ||
        `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/auth/callback`;
      const stateNonce = crypto.randomBytes(16).toString("hex");
      const signedState = signToken({
        nonce: stateNonce,
        redirectUri: redirectUri.split("?")[0],
        exp: Date.now() + 600 * 1000,
      });

      try {
        cookies?.set?.(OAUTH_STATE_COOKIE_NAME, stateNonce, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 600,
        });
      } catch {
        // Ignore
      }

      const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      url.searchParams.set("client_id", clientId);
      url.searchParams.set("redirect_uri", redirectUri.split("?")[0]);
      url.searchParams.set("response_type", "code");
      url.searchParams.set("scope", "openid email profile");
      url.searchParams.set("state", signedState);
      url.searchParams.set("prompt", "select_account");

      return {
        data: { provider: "google", url: url.toString() },
        error: null,
      };
    },

    async exchangeCodeForSession(
      code: string,
      state?: string | null
    ): Promise<{
      data: { user: AuthUser | null; session: AuthSession | null };
      error: { message: string; code?: string } | null;
    }> {
      const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
      if (!clientId || !clientSecret) {
        return {
          data: { user: null, session: null },
          error: {
            message: "Google OAuth credentials are not configured.",
            code: "missing_credentials",
          },
        };
      }

      let redirectUri = `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/auth/callback`;
      if (state) {
        const parsedState = verifyToken<{
          nonce: string;
          redirectUri: string;
          exp: number;
        }>(state);
        const cookieNonce = cookies?.get(OAUTH_STATE_COOKIE_NAME)?.value;
        if (!parsedState || (cookieNonce && parsedState.nonce !== cookieNonce)) {
          return {
            data: { user: null, session: null },
            error: { message: "Invalid OAuth state", code: "invalid_state" },
          };
        }
        if (parsedState.redirectUri) {
          redirectUri = parsedState.redirectUri;
        }
      }

      try {
        const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: redirectUri,
            grant_type: "authorization_code",
          }),
        });

        if (!tokenRes.ok) {
          const text = await tokenRes.text();
          return {
            data: { user: null, session: null },
            error: {
              message: `OAuth token exchange failed: ${text}`,
              code: "token_exchange",
            },
          };
        }

        const tokenJson = (await tokenRes.json()) as { access_token?: string };
        const profileRes = await fetch(
          "https://www.googleapis.com/oauth2/v2/userinfo",
          {
            headers: { Authorization: `Bearer ${tokenJson.access_token}` },
          }
        );

        if (!profileRes.ok) {
          return {
            data: { user: null, session: null },
            error: {
              message: "Failed to fetch Google user profile",
              code: "userinfo",
            },
          };
        }

        const googleUser = (await profileRes.json()) as {
          email?: string;
          name?: string;
          picture?: string;
        };
        if (!googleUser.email) {
          return {
            data: { user: null, session: null },
            error: {
              message: "Google account did not provide an email",
              code: "no_email",
            },
          };
        }

        const email = googleUser.email.trim().toLowerCase();
        const meta = {
          full_name: googleUser.name ?? "",
          avatar_url: googleUser.picture ?? "",
          provider: "google",
        };

        const { rows } = await pool.query<DbAuthUserRow>(
          `INSERT INTO auth.users (email, raw_user_meta_data, email_confirmed_at)
           VALUES ($1, $2::jsonb, now())
           ON CONFLICT (email) DO UPDATE SET
             email_confirmed_at = COALESCE(auth.users.email_confirmed_at, now()),
             raw_user_meta_data = auth.users.raw_user_meta_data || $2::jsonb,
             updated_at = now()
           RETURNING id, email, encrypted_password, raw_user_meta_data, email_confirmed_at, created_at, updated_at`,
          [email, JSON.stringify(meta)]
        );

        const user = toAuthUser(rows[0]);
        const { rows: profRows } = await pool.query<{
          is_active: boolean;
          anonymized_at: string | null;
          full_name: string | null;
        }>(
          `SELECT is_active, anonymized_at, full_name FROM public.profiles WHERE id = $1 LIMIT 1`,
          [user.id]
        );
        if (
          profRows.length > 0 &&
          (profRows[0].is_active === false || profRows[0].anonymized_at !== null)
        ) {
          return {
            data: { user: null, session: null },
            error: { message: "Account disabled", code: "account_disabled" },
          };
        }
        if (
          googleUser.name &&
          profRows.length > 0 &&
          !profRows[0].full_name?.trim()
        ) {
          await pool.query(
            `UPDATE public.profiles SET full_name = $2 WHERE id = $1`,
            [user.id, googleUser.name.trim()]
          );
        }

        const sessionToken = setSessionCookie(cookies, user);
        try {
          cookies?.delete?.(OAUTH_STATE_COOKIE_NAME);
        } catch {
          // Ignore
        }

        return {
          data: {
            user,
            session: { access_token: sessionToken, token_type: "bearer", user },
          },
          error: null,
        };
      } catch (err) {
        return {
          data: { user: null, session: null },
          error: { message: (err as Error).message, code: "db_error" },
        };
      }
    },

    async verifyRecoveryToken(token: string): Promise<{
      data: { user: AuthUser | null; session: AuthSession | null };
      error: { message: string } | null;
    }> {
      const parsed = verifyToken<{
        sub: string;
        email: string;
        purpose: string;
        exp: number;
      }>(token);
      if (!parsed || parsed.purpose !== "recovery") {
        return {
          data: { user: null, session: null },
          error: { message: "El link de recuperación es inválido o expiró." },
        };
      }

      const { rows } = await pool.query<DbAuthUserRow>(
        `SELECT id, email, encrypted_password, raw_user_meta_data, email_confirmed_at, created_at, updated_at
         FROM auth.users WHERE id = $1 LIMIT 1`,
        [parsed.sub]
      );
      if (rows.length === 0) {
        return {
          data: { user: null, session: null },
          error: { message: "Usuario no encontrado." },
        };
      }

      const user = toAuthUser(rows[0]);
      const sessionToken = setSessionCookie(cookies, user);
      return {
        data: {
          user,
          session: { access_token: sessionToken, token_type: "bearer", user },
        },
        error: null,
      };
    },

    async resetPasswordForEmail(
      emailInput: string,
      options?: { redirectTo?: string }
    ): Promise<{ data: Record<string, never>; error: { message: string } | null }> {
      const email = emailInput.trim().toLowerCase();
      const { rows } = await pool.query<{ id: string; email: string }>(
        `SELECT id, email FROM auth.users WHERE lower(email) = $1 LIMIT 1`,
        [email]
      );
      if (rows.length === 0) {
        return { data: {}, error: null };
      }

      const recoveryToken = signToken({
        sub: rows[0].id,
        email: rows[0].email,
        purpose: "recovery",
        exp: Date.now() + 3600 * 1000,
      });

      const baseOrigin =
        options?.redirectTo?.match(/^https?:\/\/[^/]+/)?.[0] ??
        process.env.NEXT_PUBLIC_SITE_URL ??
        "http://localhost:3000";
      const resetUrl = `${baseOrigin}/auth/callback?token=${encodeURIComponent(recoveryToken)}&next=/auth/actualizar-password`;

      await sendAuthEmail({
        to: rows[0].email,
        subject: "Recuperar contraseña — Pan de Rey",
        html: `
          <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;">
            <h2>Recuperación de contraseña</h2>
            <p>Recibimos una solicitud para restablecer tu contraseña en Pan de Rey.</p>
            <p><a href="${resetUrl}" style="display:inline-block;padding:12px 20px;background:#C5A059;color:#111;text-decoration:none;border-radius:8px;font-weight:bold;">Restablecer contraseña</a></p>
            <p style="font-size:12px;color:#666;">Este enlace expira en 1 hora. Si no solicitaste este cambio, puedes ignorar este mensaje.</p>
          </div>
        `,
      });

      return { data: {}, error: null };
    },

    async updateUser(attributes: {
      password?: string;
      data?: Record<string, unknown>;
    }): Promise<{
      data: { user: AuthUser | null };
      error: { message: string } | null;
    }> {
      const { data: current } = await this.getUser();
      if (!current.user) {
        return {
          data: { user: null },
          error: { message: "Auth session missing" },
        };
      }

      const updates: string[] = ["updated_at = now()"];
      const params: unknown[] = [];

      if (attributes.password) {
        const hash = await bcrypt.hash(attributes.password, 12);
        params.push(hash);
        updates.push(`encrypted_password = $${params.length}`);
      }
      if (attributes.data) {
        params.push(JSON.stringify(attributes.data));
        updates.push(
          `raw_user_meta_data = raw_user_meta_data || $${params.length}::jsonb`
        );
      }

      params.push(current.user.id);
      const { rows } = await pool.query<DbAuthUserRow>(
        `UPDATE auth.users SET ${updates.join(", ")} WHERE id = $${params.length}
         RETURNING id, email, encrypted_password, raw_user_meta_data, email_confirmed_at, created_at, updated_at`,
        params
      );

      return {
        data: { user: rows[0] ? toAuthUser(rows[0]) : null },
        error: null,
      };
    },

    admin: {
      async createUser(params: {
        email: string;
        password?: string;
        email_confirm?: boolean;
        user_metadata?: Record<string, unknown>;
      }): Promise<{
        data: { user: AuthUser | null };
        error: { message: string } | null;
      }> {
        try {
          const email = params.email.trim().toLowerCase();
          const hash = params.password
            ? await bcrypt.hash(params.password, 12)
            : null;
          const { rows } = await pool.query<DbAuthUserRow>(
            `INSERT INTO auth.users (email, encrypted_password, raw_user_meta_data, email_confirmed_at)
             VALUES ($1, $2, $3::jsonb, $4)
             RETURNING id, email, encrypted_password, raw_user_meta_data, email_confirmed_at, created_at, updated_at`,
            [
              email,
              hash,
              JSON.stringify(params.user_metadata ?? {}),
              params.email_confirm === false ? null : new Date().toISOString(),
            ]
          );
          return { data: { user: toAuthUser(rows[0]) }, error: null };
        } catch (err) {
          return {
            data: { user: null },
            error: { message: (err as Error).message },
          };
        }
      },

      async updateUserById(
        id: string,
        attributes: {
          email?: string;
          password?: string;
          user_metadata?: Record<string, unknown>;
          ban_duration?: string;
        }
      ): Promise<{
        data: { user: AuthUser | null };
        error: { message: string } | null;
      }> {
        try {
          const updates: string[] = ["updated_at = now()"];
          const params: unknown[] = [];

          if (attributes.email) {
            params.push(attributes.email.trim().toLowerCase());
            updates.push(`email = $${params.length}`);
          }
          if (attributes.password) {
            const hash = await bcrypt.hash(attributes.password, 12);
            params.push(hash);
            updates.push(`encrypted_password = $${params.length}`);
          }
          if (attributes.user_metadata) {
            params.push(JSON.stringify(attributes.user_metadata));
            updates.push(
              `raw_user_meta_data = raw_user_meta_data || $${params.length}::jsonb`
            );
          }

          params.push(id);
          const { rows } = await pool.query<DbAuthUserRow>(
            `UPDATE auth.users SET ${updates.join(", ")} WHERE id = $${params.length}
             RETURNING id, email, encrypted_password, raw_user_meta_data, email_confirmed_at, created_at, updated_at`,
            params
          );
          return {
            data: { user: rows[0] ? toAuthUser(rows[0]) : null },
            error: null,
          };
        } catch (err) {
          return {
            data: { user: null },
            error: { message: (err as Error).message },
          };
        }
      },

      async getUserById(id: string): Promise<{
        data: { user: AuthUser | null };
        error: { message: string } | null;
      }> {
        try {
          const { rows } = await pool.query<DbAuthUserRow>(
            `SELECT id, email, encrypted_password, raw_user_meta_data, email_confirmed_at, created_at, updated_at
             FROM auth.users WHERE id = $1 LIMIT 1`,
            [id]
          );
          return {
            data: { user: rows[0] ? toAuthUser(rows[0]) : null },
            error: null,
          };
        } catch (err) {
          return {
            data: { user: null },
            error: { message: (err as Error).message },
          };
        }
      },

      async deleteUser(id: string): Promise<{ error: { message: string } | null }> {
        try {
          await pool.query(`DELETE FROM auth.users WHERE id = $1`, [id]);
          return { error: null };
        } catch (err) {
          return { error: { message: (err as Error).message } };
        }
      },
    },
  };
}
