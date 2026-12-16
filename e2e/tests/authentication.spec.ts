import { test, expect } from "@playwright/test";

test.describe("Authentication", () => {
    test("Login page displays the required controls", async ({ page }) => {
        await page.goto("/login");

        await expect(
            page.getByRole("heading", { name: "Welcome back" })
        ).toBeVisible();

        await expect(
            page.getByLabel("Email address")
        ).toBeVisible();

        await expect(
            page.getByLabel("Password", { exact: true })
        ).toBeVisible();

        await expect(
            page.getByRole("button", { name: /Sign in/i })
        ).toBeEnabled();
    });

    test("Empty credentials prevent login", async ({ page }) => {
        await page.goto("/login");

        await page.getByRole("button", { name: /Sign in/i }).click();

        await expect(page).toHaveURL(/\/login$/);

        const email = page.getByLabel("Email address");
        const password = page.getByLabel("Password", { exact: true });

        expect(
            await email.evaluate(
                element => (element as HTMLInputElement).validity.valueMissing
            )
        ).toBe(true);

        expect(
            await password.evaluate(
                element => (element as HTMLInputElement).validity.valueMissing
            )
        ).toBe(true);
    });

    test("Unknown credentials are rejected", async ({ page }) => {
        await page.goto("/login");

        await page.getByLabel("Email address").fill(
            `e2e-${crypto.randomUUID()}@example.invalid`
        );

        await page.getByLabel("Password", { exact: true }).fill(
            "InvalidE2EPassword123!"
        );

        await page.getByRole("button", { name: /Sign in/i }).click();

        await expect(page.getByRole("alert")).toHaveText(
            "Incorrect email or password."
        );

        await expect(page).toHaveURL(/\/login$/);

        const auth = await page.evaluate(() =>
            sessionStorage.getItem("holiday-helper-auth")
        );

        expect(auth).toBeNull();
    });

    const protectedRoutes = [
        { role: "Employee", path: "/dashboard" },
        { role: "Accountant", path: "/accountant" },
        { role: "Admin", path: "/admin" },
    ];

    for (const route of protectedRoutes) {
        test(
            `Unauthenticated access to ${route.role} dashboard redirects to login`,
            async ({ page }) => {
                await page.goto(route.path);

                await expect(page).toHaveURL(/\/login$/);

                await expect(
                    page.getByLabel("Email address")
                ).toBeVisible();
            }
        );
    }
});
