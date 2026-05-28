"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { User } from "@/types";
import { signJwt } from "./jwt";

const COOKIE_NAME = "timesheet_session";

// Pre-seeded users matching backend credentials
const MOCK_USERS = [
  {
    id: "u1",
    email: "admin@example.com",
    password: "password123",
    full_name: "Admin User",
    role: "admin",
  },
  {
    id: "u2",
    email: "user@example.com",
    password: "password123",
    full_name: "Regular User",
    role: "user",
  },
];

export interface SessionData {
  token: string;
  user: User;
}

export async function login(email: string, password: string) {
  if (!email || !password) {
    throw new Error("Email and password are required");
  }

  // Find user in mock database
  const user = MOCK_USERS.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
  );

  if (!user) {
    throw new Error("Invalid email or password");
  }

  // Generate JWT token
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24; // 24 hours
  const iat = Math.floor(Date.now() / 1000);
  const claims = {
    user_id: user.id,
    email: user.email,
    role: user.role,
    exp,
    iat,
  };

  const token = signJwt(claims);

  // Prepare user object for client (exclude password)
  const userResponse = {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    role: user.role,
  };

  // Store session in httpOnly cookie
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, JSON.stringify({
    token: token,
    user: userResponse,
  }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24, // 24 hours
    path: "/",
  });

  return {
    user: userResponse,
    token: token,
  };
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
  redirect("/login");
}

export async function getSession(): Promise<SessionData | null> {
  const cookieStore = await cookies();
  const session = cookieStore.get(COOKIE_NAME);

  if (!session?.value) {
    return null;
  }

  try {
    return JSON.parse(session.value) as SessionData;
  } catch {
    return null;
  }
}

export async function getToken(): Promise<string | null> {
  const session = await getSession();
  return session?.token || null;
}

export async function getCurrentUser(): Promise<User | null> {
  const session = await getSession();
  return session?.user || null;
}
