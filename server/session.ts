import session from "express-session";
import connectPg from "connect-pg-simple";
import MemoryStore from "memorystore";

export function getSharedSession() {
  const secret = process.env.SESSION_SECRET || "dev-secret-key";

  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  
  // Use memory store in development without database
  if (!process.env.DATABASE_URL) {
    const memStore = MemoryStore(session);
    const sessionStore = new memStore({
      checkPeriod: 86400000, // prune expired entries every 24h
    });
    
    return session({
      secret,
      store: sessionStore,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        // Use secure cookies only in production
        secure: process.env.NODE_ENV === "production",
        maxAge: sessionTtl,
      },
    });
  }
  
  // Use PostgreSQL store with database
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  
  return session({
    secret,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      // Use secure cookies only in production
      secure: process.env.NODE_ENV === "production",
      maxAge: sessionTtl,
    },
  });
}
