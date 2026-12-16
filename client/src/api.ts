export const API_BASE_URL =
    window.location.hostname === "localhost" && window.location.port === "3000" && process.env.NODE_ENV !== "production"
        ? "http://localhost:5039"
        : "";

export type LoginResponse = {
    accessToken: string;
    expiresAtUtc: string;
    userId: string;
    fullName: string;
    role: "Employee" | "Accountant" | "Admin";
};

const AUTH_STORAGE_KEY = "holiday-helper-auth";

export function saveAuth(auth: LoginResponse) {
    sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
}

export function getAuth(): LoginResponse | null {
    const stored = sessionStorage.getItem(AUTH_STORAGE_KEY);

    if (!stored) return null;

    try {
        const auth = JSON.parse(stored) as LoginResponse;

        if (new Date(auth.expiresAtUtc) <= new Date()) {
            clearAuth();
            return null;
        }

        return auth;
    } catch {
        clearAuth();
        return null;
    }
}

export function clearAuth() {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
}

export async function apiRequest(
    path: string,
    options: RequestInit = {}
): Promise<Response> {
    const auth = getAuth();

    const headers = new Headers(options.headers);
    headers.set("Content-Type", "application/json");

    if (auth) {
        headers.set("Authorization", `Bearer ${auth.accessToken}`);
    }

    return fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
    });
}
