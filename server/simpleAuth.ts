import type { Express, RequestHandler } from "express";
import session from "express-session";
import { storage } from "./storage";

// Predefined user accounts
const DEMO_USERS = [
  {
    id: "admin",
    userId: "admin",
    password: "admin123",
    email: "admin@barberpro.com",
    firstName: "Admin",
    lastName: "User",
    role: "admin" as const,
    profileImageUrl: null,
  },
  {
    id: "staff",
    userId: "staff",
    password: "staff123", 
    email: "staff@barberpro.com",
    firstName: "Staff",
    lastName: "Member",
    role: "staff" as const,
    profileImageUrl: null,
  }
];

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  
  return session({
    secret: process.env.SESSION_SECRET || 'barberpro-secret-key-2024',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: sessionTtl,
    },
  });
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  
  // Initialize demo users in storage
  for (const user of DEMO_USERS) {
    const existingUser = await storage.getUser(user.id);
    if (!existingUser) {
      await storage.upsertUser({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        profileImageUrl: user.profileImageUrl,
      });
    }
  }
}

export const isAuthenticated: RequestHandler = (req, res, next) => {
  if (req.session && (req.session as any).user) {
    return next();
  }
  return res.status(401).json({ message: "Unauthorized" });
};

export const requireRole = (allowedRoles: string[]): RequestHandler => {
  return async (req, res, next) => {
    if (!req.session || !(req.session as any).user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const sessionUser = (req.session as any).user;
    const userData = await storage.getUser(sessionUser.id);
    
    if (!userData || !allowedRoles.includes(userData.role || 'staff')) {
      return res.status(403).json({ message: "Forbidden: Insufficient permissions" });
    }

    // Store user data for use in route handlers
    (req as any).userData = userData;
    return next();
  };
};

export function authenticateUser(userId: string, password: string) {
  const user = DEMO_USERS.find(u => u.userId === userId && u.password === password);
  return user ? { id: user.id, userId: user.userId, role: user.role } : null;
}