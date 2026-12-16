import { test, expect } from "@playwright/test";

import {
    authenticatedTestsEnabled,
    getStoredRole,
    loginAs,
    roleHomePages,
    type AccountRole,
} from "../fixtures/auth";

const roles: AccountRole[] = [
    "Employee",
    "Accountant",
    "Admin",
];

test.describe("Authenticated sessions", () => {
    test.skip(
        !authenticatedTestsEnabled,
        "Set HOLIDAY_HELPER_RUN_AUTHENTICATED_E2E_TESTS=true to enable authenticated tests."
    );

    for (const role of roles) {
        test.describe(role, () => {
            test("Successful login redirects to the correct dashboard",
                async ({ page }) => {
                    await loginAs(page, role);

                    await expect(page).toHaveURL(
                        `http://localhost:3000${roleHomePages[role]}`
                    );

                    expect(await getStoredRole(page)).toBe(role);
                }
            );

            test("Cross-role access redirects to own dashboard",
                async ({ page }) => {
                    await loginAs(page, role);

                    const unauthorizedRoles = roles.filter(
                        otherRole => otherRole !== role
                    );

                    for (const unauthorizedRole of unauthorizedRoles) {
                        await page.goto(
                            roleHomePages[unauthorizedRole]
                        );

                        await expect(page).toHaveURL(
                            `http://localhost:3000${roleHomePages[role]}`
                        );

                        expect(await getStoredRole(page)).toBe(role);
                    }
                }
            );

            test("Session persists after page refresh",
                async ({ page }) => {
                    await loginAs(page, role);

                    await page.reload();

                    await expect(page).toHaveURL(
                        `http://localhost:3000${roleHomePages[role]}`
                    );

                    await expect(
                        page.getByRole("link", {
                            name: "Log out",
                            exact: true,
                        })
                    ).toBeVisible();

                    expect(await getStoredRole(page)).toBe(role);
                }
            );

            test("Logout clears session and prevents protected access",
                async ({ page }) => {
                    await loginAs(page, role);

                    await page.getByRole("link", {
                        name: "Log out",
                        exact: true,
                    }).click();

                    await expect(page).toHaveURL(/\/login$/);

                    await expect(
                        page.getByLabel("Email address")
                    ).toBeVisible();

                    const hasStoredAuth = await page.evaluate(() =>
                        sessionStorage.getItem("holiday-helper-auth") !== null
                    );

                    expect(hasStoredAuth).toBe(false);

                    await page.goto(roleHomePages[role]);

                    await expect(page).toHaveURL(/\/login$/);

                    await expect(
                        page.getByLabel("Email address")
                    ).toBeVisible();
                }
            );
        });
    }
});
