import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { signJwt } from "@/lib/jwt";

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

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    // Find user in mock database
    const user = MOCK_USERS.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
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

    // Set session cookie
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

    return NextResponse.json({
      user: userResponse,
      message: "Login successful",
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "An error occurred during login" },
      { status: 500 }
    );
  }
}
