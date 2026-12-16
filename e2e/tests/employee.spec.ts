import { test, expect, type Page } from "@playwright/test";
import { authenticatedTestsEnabled, loginAs } from "../fixtures/auth";

type Account = { accountType: string; earningStart: string; earningEnd: string; usageEnd: string; availableHours: number; accruedHours: number; approvedHours: number; reservedHours: number };
type Balance = { accounts: Account[] };
type Request = { startDate: string; endDate: string; accountType: string; requestedHours: number; createdAtUtc: string; status: string };
type CalendarEvent = { startDate: string; endDate: string; type: string; title: string; employeeName?: string | null };

function responseFor(page: Page, endpoint: string) {
    return page.waitForResponse(r => r.request().method() === "GET" && new URL(r.url()).pathname === `/api/employee/${endpoint}`);
}
async function load<T>(page: Page, path: string, endpoint: string): Promise<T> {
    const pending = responseFor(page, endpoint);
    await page.goto(path);
    const response = await pending;
    expect(response.ok(), `${endpoint}: HTTP ${response.status()}`).toBe(true);
    return await response.json() as T;
}
function dateText(value: string, month: "short" | "long" = "short") {
    return value ? new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month, year: "numeric" }) : "—";
}
function hours(value: number) { return `${value.toFixed(2)} hours`; }
function total(accounts: Account[], type: string, field: "availableHours" | "reservedHours") {
    return accounts.filter(a => a.accountType === type).reduce((sum, a) => sum + a[field], 0);
}
async function stat(page: Page, label: string, value: string | number) {
    const card = page.locator(".accountant-stat-card").filter({ has: page.getByText(label, { exact: true }) });
    await expect(card.locator("strong")).toHaveText(String(value));
}
function panel(page: Page, heading: string) {
    return page.locator(".accountant-panel").filter({ has: page.getByRole("heading", { name: heading, exact: true }) });
}
async function noErrors(page: Page) { await expect(page.locator(".admin-error")).toHaveCount(0); }

const blockedWrites = new WeakMap<Page, string[]>();

test.describe("Employee functionality", () => {
    test.skip(!authenticatedTestsEnabled, "Authenticated E2E tests require explicit opt-in");
    test.beforeEach(async ({ page }) => {
        await loginAs(page, "Employee");
        const attempts: string[] = [];
        blockedWrites.set(page, attempts);
        await page.route("**/api/**", async route => {
            const method = route.request().method();
            if (["GET", "HEAD", "OPTIONS"].includes(method)) await route.continue();
            else { attempts.push(`${method} ${new URL(route.request().url()).pathname}`); await route.abort(); }
        });
    });
    test.afterEach(async ({ page }) => {
        expect(blockedWrites.get(page) ?? [], "Unexpected API mutation attempts").toEqual([]);
    });

    test("Dashboard retrieves and displays holiday statistics", async ({ page }) => {
        const balancePending = responseFor(page, "holiday-balance");
        const requestsPending = responseFor(page, "holiday-requests");
        await page.goto("/dashboard");
        const [b, r] = await Promise.all([balancePending, requestsPending]);
        expect(b.ok()).toBe(true); expect(r.ok()).toBe(true);
        const balance: Balance = await b.json();
        const requests: Request[] = await r.json();
        expect(Array.isArray(balance.accounts)).toBe(true);
        expect(Array.isArray(requests)).toBe(true);
        await stat(page, "Available holiday", `${total(balance.accounts, "Weeks1To5", "availableHours").toFixed(2)} h`);
        await stat(page, "Sixth-week holiday", `${total(balance.accounts, "Week6", "availableHours").toFixed(2)} h`);
        await stat(page, "Pending requests", requests.filter(r => r.status === "Pending").length);
        await stat(page, "All requests", requests.length);
        await noErrors(page);
    });

    test("Dashboard displays correct navigation links", async ({ page }) => {
        const quick = panel(page, "What would you like to do?");
        for (const [name, path] of [["Request holiday", "/holiday-requests"], ["View holiday balance", "/holiday-balance"], ["Holiday calendar", "/calendar"], ["My profile", "/profile"]]) {
            const link = quick.getByRole("link", { name: new RegExp(name, "i") });
            await expect(link).toBeVisible(); await expect(link).toHaveAttribute("href", path!);
        }
    });

    test("Holiday balance displays available and reserved hours", async ({ page }) => {
        const b = await load<Balance>(page, "/holiday-balance", "holiday-balance");
        expect(Array.isArray(b.accounts)).toBe(true);
        for (const [label, type] of [["Ordinary holiday", "Weeks1To5"], ["Sixth-week", "Week6"]] as const) {
            await stat(page, `${label} available`, hours(total(b.accounts, type, "availableHours")));
            await stat(page, `${label} reserved`, hours(total(b.accounts, type, "reservedHours")));
        }
        await noErrors(page);
    });

    test("Holiday balance displays ordinary and sixth-week account details", async ({ page }) => {
        const b = await load<Balance>(page, "/holiday-balance", "holiday-balance");
        for (const [title, type] of [["Weeks 1–5", "Weeks1To5"], ["Week 6", "Week6"]]) {
            const section = panel(page, title!);
            await expect(section).toBeVisible();
            const accounts = b.accounts.filter(a => a.accountType === type);
            await expect(section.locator("tbody tr")).toHaveCount(accounts.length);
            if (!accounts.length) await expect(section.getByText("No holiday accounts available")).toBeVisible();
            for (const [i, a] of accounts.entries()) {
                await expect(section.locator("tbody tr").nth(i).locator("td")).toHaveText([`${dateText(a.earningStart)} – ${dateText(a.earningEnd)}`, hours(a.accruedHours), hours(a.approvedHours), hours(a.reservedHours), hours(a.availableHours), dateText(a.usageEnd)]);
            }
        }
        await noErrors(page);
    });

    test("Holiday request history matches the API response", async ({ page }) => {
        const requests = await load<Request[]>(page, "/holiday-requests", "holiday-requests");
        expect(Array.isArray(requests)).toBe(true);
        const history = panel(page, "Your requests");
        await expect(page.getByText("Loading your requests...")).toHaveCount(0);
        await expect(history.locator("tbody tr")).toHaveCount(requests.length);
        if (!requests.length) await expect(history.getByText("You haven't submitted any holiday requests yet")).toBeVisible();
        for (const [i, r] of requests.entries()) {
            await expect(history.locator("tbody tr").nth(i).locator("td")).toHaveText([`${dateText(r.startDate)} – ${dateText(r.endDate)}`, r.accountType === "Week6" ? "Week 6" : "Weeks 1–5", r.requestedHours.toFixed(2), dateText(r.createdAtUtc), r.status]);
        }
        await noErrors(page);
    });

    test("Holiday request status statistics are calculated correctly", async ({ page }) => {
        const requests = await load<Request[]>(page, "/holiday-requests", "holiday-requests");
        for (const status of ["Pending", "Approved", "Declined"]) await stat(page, status, requests.filter(r => r.status === status).length);
        await stat(page, "Total requests", requests.length);
        await noErrors(page);
    });

    test("Holiday request form displays required controls", async ({ page }) => {
        await page.goto("/holiday-requests");
        const account = page.getByLabel("Holiday account", { exact: true });
        await expect(account).toHaveValue("Weeks1To5");
        await expect(account.locator("option")).toHaveText(["Weeks 1–5", "Week 6"]);
        await expect(account).toHaveAttribute("required", "");
        for (const label of ["First day of holiday", "Last day of holiday"]) {
            const field = page.getByLabel(label, { exact: true });
            await expect(field).toBeVisible(); await expect(field).toHaveAttribute("type", "date"); await expect(field).toHaveAttribute("required", "");
        }
        await expect(page.getByLabel("Comment (optional)")).toHaveAttribute("maxlength", "500");
        await expect(page.getByRole("button", { name: "Submit holiday request" })).toBeEnabled();
    });

    test("Empty holiday request form prevents submission", async ({ page }) => {
        await page.goto("/holiday-requests");
        await page.getByRole("button", { name: "Submit holiday request" }).click();
        for (const label of ["First day of holiday", "Last day of holiday"]) {
            expect(await page.getByLabel(label).evaluate(el => (el as HTMLInputElement).validity.valueMissing)).toBe(true);
        }
        await expect(page.locator(".employee-request-form")).toBeVisible();
        await expect(page.locator(".request-success")).toHaveCount(0);
    });

    test("Holiday cost estimate retrieves and displays calculated hours", async ({ page }) => {
        await page.goto("/holiday-requests");
        // Use a future full working week, avoiding assumptions about individual weekdays.
        const start = await page.evaluate(() => {
            const d = new Date(); d.setDate(d.getDate() + 14);
            d.setDate(d.getDate() + (8 - d.getDay()) % 7);
            return d.toLocaleDateString("en-CA");
        });
        const endDate = new Date(`${start}T12:00:00Z`); endDate.setUTCDate(endDate.getUTCDate() + 4);
        const end = endDate.toISOString().slice(0, 10);
        await page.getByLabel("First day of holiday").fill(start);
        const pending = responseFor(page, "holiday-request-preview");
        await page.getByLabel("Last day of holiday").fill(end);
        const response = await pending;
        expect(response.ok(), `Preview HTTP ${response.status()}`).toBe(true);
        const query = new URL(response.url()).searchParams;
        expect(query.get("startDate")).toBe(start); expect(query.get("endDate")).toBe(end); expect(query.get("accountType")).toBe("Weeks1To5");
        const preview = await response.json();
        const grid = page.locator(".holiday-preview-grid");
        for (const [label, field] of [["Available balance", "availableHours"], ["Requested hours", "requestedHours"], ["Remaining balance", "remainingHours"]]) {
            expect(typeof preview[field!]).toBe("number");
            await expect(grid.locator("div").filter({ has: page.getByText(label!, { exact: true }) }).locator("strong")).toHaveText(hours(preview[field!]));
        }
        await noErrors(page);
    });

    test("Employee calendar retrieves and displays holiday events", async ({ page }) => {
        const events = await load<CalendarEvent[]>(page, "/calendar", "calendar-events");
        expect(Array.isArray(events)).toBe(true);
        await expect(page.getByText("Loading calendar...", { exact: true })).toHaveCount(0);
        await expect(page.getByText("Could not load calendar events.")).toHaveCount(0);
        const today = await page.evaluate(() => new Date().toLocaleDateString("en-CA"));
        const first = new Date(`${today.slice(0, 7)}-01T12:00:00Z`);
        first.setUTCDate(first.getUTCDate() - (first.getUTCDay() + 6) % 7);
        const days = page.locator(".calendar-grid .calendar-day");
        await expect(days).toHaveCount(42);
        for (let i = 0; i < 42; i++) {
            const d = new Date(first); d.setUTCDate(d.getUTCDate() + i);
            const key = d.toISOString().slice(0, 10);
            const expected = events.filter(e => ["approved", "company-holiday"].includes(e.type) && e.startDate <= key && e.endDate >= key);
            await expect(days.nth(i).locator(".event-dot")).toHaveCount(expected.length);
            for (const [j, e] of expected.entries()) {
                const title = e.type === "company-holiday" ? e.title : e.employeeName ?? "Holiday";
                await expect(days.nth(i).locator(".event-dot").nth(j)).toHaveAttribute("title", `${title}: ${e.startDate} – ${e.endDate}`);
            }
        }
    });

    test("Calendar month navigation works correctly", async ({ page }) => {
        await page.goto("/calendar");
        const heading = page.locator(".calendar-header h3");
        const months = await page.evaluate(() => {
            const d = new Date();
            return [0, 1, -1].map(offset => new Date(d.getFullYear(), d.getMonth() + offset, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" }));
        });
        await expect(heading).toHaveText(months[0]!);
        await page.getByRole("button", { name: "Next month" }).click(); await expect(heading).toHaveText(months[1]!);
        await page.getByRole("button", { name: "Previous month" }).click();
        await page.getByRole("button", { name: "Previous month" }).click(); await expect(heading).toHaveText(months[2]!);
        await page.getByRole("button", { name: "Today", exact: true }).click(); await expect(heading).toHaveText(months[0]!);
    });

    test("Employee profile displays registered personal information", async ({ page }) => {
        const p = await load<{fullName: string; email: string; department: string | null; employmentStartDate: string}>(page, "/profile", "profile");
        await expect(page.getByRole("heading", { name: "My profile", exact: true })).toBeVisible();
        const grid = page.locator(".employee-profile-grid");
        for (const [label, value] of [["Full name", p.fullName], ["Email address", p.email], ["Department", p.department || "Not assigned"], ["Employment start date", p.employmentStartDate ? dateText(p.employmentStartDate, "long") : "Not available"], ["Role", "Employee"]]) {
            await expect(grid.locator("div").filter({ has: page.getByText(label!, { exact: true }) }).locator("strong")).toHaveText(value!);
        }
        await noErrors(page);
    });
});
