import { expect, type Page } from "@playwright/test";

export type AccountRole = "Employee" | "Accountant" | "Admin";

export const authenticatedTestsEnabled =
    process.env.HOLIDAY_HELPER_RUN_AUTHENTICATED_E2E_TESTS === "true";

export const roleHomePages: Record<AccountRole, string> = {
    Employee: "/dashboard",
    Accountant: "/accountant",
    Admin: "/admin",
};

function requiredEnvironmentVariable(name: string): string {
    const value = process.env[name];

    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }

    return value;
}

export function getCredentials(role: AccountRole) {
    const prefix = `E2E_${role.toUpperCase()}`;

    return {
        email: requiredEnvironmentVariable(`${prefix}_EMAIL`),
        password: requiredEnvironmentVariable(`${prefix}_PASSWORD`),
    };
}

export async function getStoredRole(page: Page): Promise<string | null> {
    return page.evaluate(() => {
        const stored = sessionStorage.getItem("holiday-helper-auth");

        if (!stored) {
            return null;
        }

        return JSON.parse(stored).role ?? null;
    });
}

export async function loginAs(page: Page, role: AccountRole) {
    const credentials = getCredentials(role);

    await page.goto("/login");

    await page.getByLabel("Email address").fill(credentials.email);

    await page.getByLabel("Password", { exact: true })
        .fill(credentials.password);

    await page.getByRole("button", { name: /Sign in/i }).click();

    await expect(page).toHaveURL(
        `http://localhost:3000${roleHomePages[role]}`
    );

    await expect(
        page.getByRole("link", { name: "Log out", exact: true })
    ).toBeVisible();

    expect(await getStoredRole(page)).toBe(role);
}
