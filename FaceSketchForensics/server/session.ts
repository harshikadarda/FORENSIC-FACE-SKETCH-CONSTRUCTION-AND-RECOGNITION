import session from "express-session";
import connectPg from "connect-pg-simple";

export function getSharedSession() {
  if (!process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET environment variable is required");
  }

  const sessionTtlSeconds = 30 * 24 * 60 * 60; // 30 days in seconds (for store)
  const sessionTtlMs = sessionTtlSeconds * 1000; // 30 days in ms (for cookie)
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtlSeconds, // connect-pg-simple expects seconds
    tableName: "sessions",
  });
  
  return session({
    secret: process.env.SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    rolling: true, // Refresh session expiry on each request
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax", // Allows cookies on same-site navigation
      maxAge: sessionTtlMs,
    },
  });
}
