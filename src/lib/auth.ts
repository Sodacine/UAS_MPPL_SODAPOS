import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "sodapos_session";

export interface StaffSession {
  id_staff: number;
  username: string;
  nama_staff: string;
}

function getJwtSecret() {
  const secret =
    process.env.JWT_SECRET || "sodapos-cloud-kitchen-secret-key-2026";
  return new TextEncoder().encode(secret);
}

export async function signStaffToken(payload: StaffSession): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getJwtSecret());
}

export async function verifyStaffToken(
  token: string
): Promise<StaffSession | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.id_staff === "number" &&
      typeof payload.username === "string" &&
      typeof payload.nama_staff === "string"
    ) {
      return {
        id_staff: payload.id_staff,
        username: payload.username,
        nama_staff: payload.nama_staff,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getSessionStaff(): Promise<StaffSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyStaffToken(token);
}

