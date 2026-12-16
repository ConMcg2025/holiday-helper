import { test, expect, type Page } from "@playwright/test";
import { authenticatedTestsEnabled, loginAs } from "../fixtures/auth";

function getResponse(page: Page, path: string) {
    return page.waitForResponse(response =>
        new URL(response.url()).pathname === path &&
        response.request().method() === "GET"
    );
}

async function openSchedules(page: Page) {
    await page.goto("/admin/schedules");
    await expect(page.getByRole("heading", { name: "Employee schedules", exact: true })).toBeVisible();
    await expect(page.getByRole("table")).toBeVisible();
    await expect(page.getByRole("alert")).toHaveCount(0);
}

async function openCalendar(page: Page) {
    const pending = getResponse(page, "/api/admin/non-working-days");
    await page.goto("/admin/company-calendar");
    const response = await pending;
    expect(response.ok()).toBe(true);
    const entries = await response.json();
    expect(Array.isArray(entries)).toBe(true);
    await expect(page.getByRole("heading", { name: "Company calendar", exact: true })).toBeVisible();
    await expect(page.getByRole("table")).toBeVisible();
    await expect(page.getByRole("alert")).toHaveCount(0);
    return entries;
}

async function openRules(page: Page) {
    const historyPending = getResponse(page, "/api/admin/holiday-rules");
    const currentPending = getResponse(page, "/api/admin/holiday-rules/current");
    await page.goto("/admin/rules");
    const [historyResponse, currentResponse] = await Promise.all([historyPending, currentPending]);
    expect(historyResponse.ok()).toBe(true);
    expect(currentResponse.ok() || currentResponse.status() === 404).toBe(true);
    const history = await historyResponse.json();
    const current = currentResponse.ok() ? await currentResponse.json() : null;
    expect(Array.isArray(history)).toBe(true);
    await expect(page.getByRole("heading", { name: "Global holiday rules" })).toBeVisible();
    await expect(page.getByRole("table")).toBeVisible();
    await expect(page.getByRole("alert")).toHaveCount(0);
    return { history, current };
}

test.describe("Admin settings", () => {
    test.skip(!authenticatedTestsEnabled, "Authenticated E2E tests are disabled.");

    test.beforeEach(async ({ page }) => {
        await loginAs(page, "Admin");
        // Fail closed: these tests must never send a database mutation.
        await page.route("**/api/**", async route => {
            if (["GET", "HEAD", "OPTIONS"].includes(route.request().method())) {
                await route.continue();
            } else {
                await route.abort();
                throw new Error("Unexpected API mutation in read-only Admin test");
            }
        });
    });

    test("Employee schedules retrieve and display registered periods", async ({ page }) => {
        const responses: import("@playwright/test").Response[] = [];
        page.on("response", response => {
            if (/^\/api\/admin\/employees\/[^/]+\/working-schedules$/.test(new URL(response.url()).pathname)
                && response.request().method() === "GET") responses.push(response);
        });
        const pending = getResponse(page, "/api/admin/employees");
        await openSchedules(page);
        const employeesResponse = await pending;
        expect(employeesResponse.ok()).toBe(true);
        const employees = await employeesResponse.json();
        expect(Array.isArray(employees)).toBe(true);
        const responsesByPath = new Map<string, import("@playwright/test").Response>();
        for (const response of responses) {
            expect(response.ok()).toBe(true);
            responsesByPath.set(new URL(response.url()).pathname, response);
        }
        const expectedPaths = employees.map((employee: { id: string }) =>
            `/api/admin/employees/${employee.id}/working-schedules`
        );
        expect([...responsesByPath.keys()].sort()).toEqual(expectedPaths.sort());

        let count = 0;
        for (const response of responsesByPath.values()) {
            const periods = await response.json();
            expect(Array.isArray(periods)).toBe(true);
            count += periods.length;
        }
        const table = page.getByRole("table");
        for (const name of ["Employee", "Department", "Effective from", "Working days and hours", "Weekly hours"]) {
            await expect(table.getByRole("columnheader", { name, exact: true })).toBeVisible();
        }
        await expect(table.locator("tbody tr")).toHaveCount(count || 1);
        if (!count) await expect(table.getByText("No schedule periods match these filters")).toBeVisible();
    });

    test("Employee schedules filter by department", async ({ page }) => {
        await openSchedules(page);
        const filter = page.getByRole("combobox", { name: /^Filter by department/ });
        const rows = page.getByRole("table").locator("tbody tr");
        const original = (await rows.allTextContents()).map(text => text.replace(/\s+/g, " ").trim());
        const departments = await filter.locator("option").evaluateAll(options =>
            options.map(option => (option as HTMLOptionElement).value).filter(Boolean));
        test.skip(departments.length === 0, "No departments available in the shared database.");
        const department = departments[0]!;
        const expectedCount = await rows.evaluateAll((elements, value) => elements.filter(row => row.children[1]?.textContent?.trim() === value).length, department);
        await filter.selectOption(department);
        await expect(filter).toHaveValue(department);
        await expect(rows).toHaveCount(expectedCount || 1);
        if (expectedCount === 0) {
            await expect(rows.first()).toContainText("No schedule periods match these filters");
        } else {
            for (const row of await rows.all()) await expect(row.locator("td").nth(1)).toHaveText(department);
        }
        await page.getByRole("button", { name: "Clear filters" }).click();
        await expect(filter).toHaveValue("");
        await expect(rows).toHaveText(original);
    });

    test("Employee schedules display working hours modification form", async ({ page }) => {
        await openSchedules(page);
        await page.getByRole("button", { name: "+ Add schedule", exact: true }).click();
        await expect(page.getByRole("heading", { name: "Change working hours" })).toBeVisible();
        const form = page.locator("form.admin-form");
        await expect(form.getByRole("combobox", { name: /^Department/ })).toBeVisible();
        await expect(form.getByRole("combobox", { name: /^Employee \/ Accountant/ })).toHaveAttribute("required", "");
        await expect(form.getByLabel("Effective from", { exact: true })).toHaveAttribute("required", "");
        await expect(form.locator(".schedule-day-row")).toHaveCount(5);
        const allDays = form.locator(".schedule-all-days-inputs");
        await allDays.getByLabel("From", { exact: true }).fill("08:00");
        await allDays.getByLabel("To", { exact: true }).fill("16:00");
        await allDays.getByRole("button", { name: "Apply to all weekdays" }).click();
        for (const row of await form.locator(".schedule-day-row").all()) {
            await expect(row.getByLabel("From", { exact: true })).toHaveValue("08:00");
            await expect(row.getByLabel("To", { exact: true })).toHaveValue("16:00");
        }
        await expect(form.locator(".schedule-total")).toContainText("40.00 h");
        await expect(form.getByRole("button", { name: "Save schedule period" })).toBeVisible();
        await form.getByRole("button", { name: "Cancel", exact: true }).click();
        await expect(form).toHaveCount(0);
    });

    test("Company calendar retrieves and displays registered holidays", async ({ page }) => {
        const entries = await openCalendar(page);
        await expect(page.getByRole("heading", { name: `${entries.length} calendar entries` })).toBeVisible();
        const rows = page.getByRole("table").locator("tbody tr");
        await expect(rows).toHaveCount(entries.length || 1);
        if (!entries.length) await expect(rows.first()).toContainText("No company holidays have been registered");
        for (const entry of entries) {
            const row = rows.filter({ has: page.getByRole("cell", { name: entry.calendarDate, exact: true }) })
                .filter({ has: page.getByRole("cell", { name: entry.name, exact: true }) });
            await expect(row).toHaveCount(1);
            await expect(row.getByRole("cell", { name: entry.kind === "PublicHoliday" ? "Public holiday" : "Company holiday", exact: true })).toBeVisible();
        }
    });

    test("Company calendar displays holiday creation controls", async ({ page }) => {
        await openCalendar(page);
        await expect(page.getByRole("heading", { name: "Add a company calendar entry" })).toBeVisible();
        await expect(page.getByLabel("Holiday name", { exact: true })).toHaveAttribute("required", "");
        await expect(page.getByLabel("Date", { exact: true })).toHaveAttribute("required", "");
        const type = page.getByRole("combobox", { name: /^Type/ });
        await expect(type).toHaveValue("Company holiday");
        await expect(type.locator("option")).toHaveCount(2);
        await type.selectOption("Public holiday");
        await expect(type).toHaveValue("Public holiday");
        await expect(page.getByRole("button", { name: "Add holiday", exact: true })).toBeEnabled();
    });

    test("Company calendar validates required form inputs", async ({ page }) => {
        await openCalendar(page);
        const name = page.getByLabel("Holiday name", { exact: true });
        const date = page.getByLabel("Date", { exact: true });
        await expect(name).toHaveValue("");
        await expect(date).toHaveValue("");
        await page.getByRole("button", { name: "Add holiday", exact: true }).click();
        for (const input of [name, date]) {
            expect(await input.evaluate(element => (element as HTMLInputElement).validity.valueMissing)).toBe(true);
        }
        await expect(page.getByRole("status")).toHaveCount(0);
        await expect(page).toHaveURL(/\/admin\/company-calendar$/);
    });

    test("Holiday rules retrieve and display current accrual settings", async ({ page }) => {
        const { current } = await openRules(page);
        await expect(page.getByRole("heading", { name: "Accrual settings" })).toBeVisible();
        if (!current) {
            await expect(page.getByText("No currently applicable holiday rule was found.")).toBeVisible();
            return;
        }
        const summary = page.locator(".admin-rule-summary");
        await expect(summary).toContainText(`${Number(current.weeks1To5DaysPerMonth).toFixed(3)} days accrued per month`);
        await expect(summary).toContainText(`${Number(current.week6HoursPerMonth).toFixed(3)} hours accrued per month`);
        await expect(summary).toContainText(`${current.fullTimeWeeklyHours} hours per week`);
        await expect(page.getByText(/^Current rules effective from:/)).toContainText(current.effectiveFrom);
    });

    test("Holiday rules display registered rule versions", async ({ page }) => {
        const { history } = await openRules(page);
        await expect(page.getByRole("heading", { name: "Registered rule versions" })).toBeVisible();
        const rows = page.getByRole("table").locator("tbody tr");
        await expect(rows).toHaveCount(history.length || 1);
        if (!history.length) await expect(rows.first()).toContainText("No holiday rules have been registered.");
        const sorted = [...history].sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom));
        for (const [index, rule] of sorted.entries()) {
            const cells = rows.nth(index).getByRole("cell");
            await expect(cells.nth(0)).toHaveText(rule.effectiveFrom);
            await expect(cells.nth(1)).toHaveText(`${Number(rule.weeks1To5DaysPerMonth).toFixed(3)} days/month`);
            await expect(cells.nth(2)).toContainText(`${Number(rule.week6HoursPerMonth).toFixed(3)} hours/month`);
            await expect(cells.nth(3)).toHaveText(`${rule.fullTimeWeeklyHours} h`);
        }
    });

    test("Holiday rules display accrual rate form controls", async ({ page }) => {
        const { history } = await openRules(page);
        await expect(page.getByRole("heading", { name: "Add an accrual rate" })).toBeVisible();
        const account = page.getByRole("combobox", { name: /^Holiday account/ });
        const rate = page.getByRole("spinbutton", { name: /^Accrual per month/ });
        await expect(account).toHaveValue("Weeks 1–5");
        await expect(rate).toHaveAttribute("required", "");
        await expect(rate).toHaveAttribute("min", "0.0001");
        await expect(page.getByLabel("Effective from", { exact: true })).toHaveAttribute("required", "");
        await account.selectOption("Week 6");
        await expect(rate).toHaveAccessibleName(/hours/);
        await expect(rate).toHaveAttribute("min", "0");
        const submit = page.getByRole("button", { name: "Add rule version" });
        if (history.length) await expect(submit).toBeEnabled();
        else await expect(submit).toBeDisabled();
    });
});
