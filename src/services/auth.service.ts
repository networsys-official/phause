import { clearToken, getToken } from "@/lib/auth";

export type LoginInput = {
  email: string;
  password: string;
};

const LOGOUT_REDIRECT_URL = "https://phause.webandappdevelopmenttech.com";

export async function login(input: LoginInput) {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const message = result?.message || result?.error || "We couldn't sign you in. Please check your details and try again.";
    throw new Error(Array.isArray(message) ? message.join(" ") : message);
  }

  return result;
}

export async function logoutUser(): Promise<void> {
  const token = getToken();

  try {
    if (token) {
      const response = await fetch("/api/shared-auth/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const result = await response.json().catch(() => null);

      if (!response.ok || result?.success === false) {
        const message = result?.message || result?.error || `Logout failed (HTTP ${response.status}).`;
        throw new Error(Array.isArray(message) ? message.join(" ") : message);
      }
    }
  } catch (error) {
    console.error("Logout API error:", error);
  } finally {
    clearToken();
    window.location.assign(LOGOUT_REDIRECT_URL);
  }
}

export async function requestPasswordReset(email: string) {
  const response = await fetch("/api/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });

  const result = await response.json().catch(() => null);
  const message = result?.message || result?.error;
  const errorMessage = Array.isArray(message)
    ? message.join(" ")
    : typeof message === "string"
      ? message
      : "We couldn't send a reset link. Please try again.";

  if (!response.ok || result?.success === false || result?.error) {
    throw new Error(errorMessage);
  }

  return result;
}

export async function resetPassword(token: string, newPassword: string) {
  const response = await fetch("/api/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, newPassword }),
    cache: "no-store",
  });

  const result = await response.json().catch(() => null);
  const message = result?.message || result?.error;
  const errorMessage = Array.isArray(message)
    ? message.join(" ")
    : typeof message === "string"
      ? message
      : "We couldn't reset your password. Please try again.";

  if (!response.ok || result?.success === false || result?.error) {
    throw new Error(errorMessage);
  }

  return result;
}
