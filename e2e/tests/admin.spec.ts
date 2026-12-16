import { test, expect, type Page } from "@playwright/test";

import {
    authenticatedTestsEnabled,
    loginAs,
} from "../fixtures/auth";

function getFormControl(page: Page, name: string) {
    switch (name) {
        case "Department":
            return page.getByRole("combobox", {
                name: /^Department\b/,
            });

        case "Account role":
            return page.getByRole("combobox", {
                name: /^Account role\b/,
            });

        default:
            return page.getByLabel(name, {
                exact: true,
            });
    }
}

test.describe("Admin functionality", () => {
    test.skip(
        !authenticatedTestsEnabled,
        "Set HOLIDAY_HELPER_RUN_AUTHENTICATED_E2E_TESTS=true to enable authenticated tests."
    );

    test.beforeEach(async ({ page }) => {
        await loginAs(page, "Admin");
    });

    test("Admin dashboard loads and displays statistics",
        async ({ page }) => {
            await expect(
                page.getByRole("heading", {
                    name: "Admin overview",
                    exact: true,
                })
            ).toBeVisible();

            const statistics = [
                "Employee accounts",
                "Accountant accounts",
                "Upcoming company holidays",
                "Next company holiday",
            ];

            for (const statistic of statistics) {
                const card = page.locator(".accountant-stat-card")
                    .filter({
                        has: page.getByText(statistic, {
                            exact: true,
                        }),
                    });

                await expect(card).toBeVisible();

                await expect(
                    card.locator("strong")
                ).not.toHaveText("...");

                await expect(
                    card.locator("strong")
                ).not.toBeEmpty();
            }

            await expect(page.getByRole("alert")).toHaveCount(0);
        }
    );

    test("Dashboard displays the four quick actions",
        async ({ page }) => {
            const quickActions = [
                {
                    name: /Manage users/i,
                    path: "/admin/users",
                },
                {
                    name: /Manage schedules/i,
                    path: "/admin/schedules",
                },
                {
                    name: /Edit company calendar/i,
                    path: "/admin/company-calendar",
                },
                {
                    name: /Manage holiday rules/i,
                    path: "/admin/rules",
                },
            ];

            await expect(
                page.getByRole("heading", {
                    name: "Quick actions",
                })
            ).toBeVisible();

            for (const action of quickActions) {
                const link = page.getByRole("link", {
                    name: action.name,
                });

                await expect(link).toBeVisible();

                await expect(link).toHaveAttribute(
                    "href",
                    action.path
                );
            }
        }
    );

    test("User management retrieves and displays accounts",
        async ({ page }) => {
            const responsePromise = page.waitForResponse(
                response =>
                    new URL(response.url()).pathname ===
                    "/api/admin/employees" &&
                    response.request().method() === "GET"
            );

            await page.getByRole("link", {
                name: /Manage users/i,
            }).click();

            const response = await responsePromise;

            expect(response.ok()).toBe(true);

            const accounts = await response.json();

            expect(Array.isArray(accounts)).toBe(true);

            await expect(page).toHaveURL(/\/admin\/users$/);

            await expect(
                page.getByRole("heading", {
                    name: "User Management",
                    exact: true,
                })
            ).toBeVisible();

            await expect(
                page.getByText("Loading accounts...", {
                    exact: true,
                })
            ).toHaveCount(0);

            await expect(
                page.getByRole("heading", {
                    name: `${accounts.length} accounts`,
                    exact: true,
                })
            ).toBeVisible();

            if (accounts.length === 0) {
                await expect(
                    page.getByText(
                        "No employee or accountant accounts found"
                    )
                ).toBeVisible();
            } else {
                const table = page.getByRole("table");

                await expect(table).toBeVisible();

                const columns = [
                    "Name",
                    "Email / login",
                    "Department",
                    "Role",
                    "Employment start",
                ];

                for (const column of columns) {
                    await expect(
                        table.getByRole("columnheader", {
                            name: column,
                            exact: true,
                        })
                    ).toBeVisible();
                }

                await expect(
                    table.locator("tbody tr")
                ).toHaveCount(accounts.length);
            }
        }
    );

    test("Create account form displays the required controls",
        async ({ page }) => {
            await page.goto("/admin/users");

            await page.getByRole("button", {
                name: "+ Create user",
                exact: true,
            }).click();

            await expect(
                page.getByRole("heading", {
                    name: "Create a new account",
                })
            ).toBeVisible();

            const requiredControls = [
                "Full name",
                "Email",
                "Password",
                "Department",
                "Employment start date",
            ];

            for (const control of requiredControls) {
                const input = getFormControl(page, control);

                await expect(input).toBeVisible();

                await expect(input).toHaveAttribute("required", "");
            }

            const role = getFormControl(page, "Account role");

            await expect(role).toHaveValue("Employee");

            await expect(
                role.locator("option")
            ).toHaveCount(2);

            await expect(
                role.locator('option[value="Accountant"]')
            ).toHaveCount(1);

            await expect(
                page.getByText("Default working schedule", {
                    exact: true,
                })
            ).toBeVisible();

            await expect(
                page.getByRole("button", {
                    name: "Create account",
                    exact: true,
                })
            ).toBeEnabled();

            await expect(
                page.getByRole("button", {
                    name: "Cancel",
                    exact: true,
                })
            ).toBeEnabled();
        }
    );

    test("Empty account creation form prevents submission",
        async ({ page }) => {
            await page.goto("/admin/users");

            await page.getByRole("button", {
                name: "+ Create user",
                exact: true,
            }).click();

            let submissionAttempts = 0;

            await page.route(
                "**/api/admin/employees",
                async route => {
                    if (route.request().method() === "POST") {
                        submissionAttempts++;
                        await route.abort();
                    } else {
                        await route.continue();
                    }
                }
            );

            await page.getByRole("button", {
                name: "Create account",
                exact: true,
            }).click();

            const requiredControls = [
                "Full name",
                "Email",
                "Password",
                "Department",
            ];

            for (const control of requiredControls) {
                const valueMissing = await getFormControl(
                    page,
                    control
                ).evaluate(element =>
                    (
                        element as
                            HTMLInputElement |
                            HTMLSelectElement
                    ).validity.valueMissing
                );

                expect(valueMissing).toBe(true);
            }

            expect(submissionAttempts).toBe(0);

            await expect(page).toHaveURL(/\/admin\/users$/);

            await expect(
                page.getByRole("heading", {
                    name: "Create a new account",
                })
            ).toBeVisible();
        }
    );

    test("Cancelling account creation resets the form",
        async ({ page }) => {
            await page.goto("/admin/users");

            const openForm = page.getByRole("button", {
                name: "+ Create user",
                exact: true,
            });

            await openForm.click();

            await page.getByLabel("Full name", {
                exact: true,
            }).fill("E2E Unsaved Account");

            await page.getByLabel("Email", {
                exact: true,
            }).fill("e2e-unsaved@businessesbjerg.com");

            await page.getByLabel("Password", {
                exact: true,
            }).fill("UnsavedE2EPassword123!");

            await getFormControl(page, "Account role")
                .selectOption("Accountant");

            await getFormControl(page, "Department")
                .selectOption("Finance");

            await page.getByRole("button", {
                name: "Cancel",
                exact: true,
            }).click();

            await expect(
                page.getByRole("heading", {
                    name: "Create a new account",
                })
            ).toHaveCount(0);

            await openForm.click();

            for (const control of [
                "Full name",
                "Email",
                "Password",
                "Department",
            ]) {
                await expect(
                    getFormControl(page, control)
                ).toHaveValue("");
            }

            await expect(
                getFormControl(page, "Account role")
            ).toHaveValue("Employee");
        }
    );
});
