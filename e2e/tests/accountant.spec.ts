import { test, expect, type Page, type Response } from "@playwright/test";
import { authenticatedTestsEnabled, loginAs } from "../fixtures/auth";

type Employee = { id: string; fullName: string; email: string; department: string | null; employmentStartDate: string };
type Request = { id: string; employeeName: string; status: string; requestedHours: number; accountType: string; startDate: string; endDate: string };
type Balance = { employeeName: string; accountType: string; usageEnd: string; remainingHours: number };
type Schedule = { effectiveFrom: string; weeklyHours: number; workingDays: { weekday: number; startTime: string; endTime: string }[] };
type Activity = Request & { decidedBy: string; declineComment: string | null };
type Event = { type: string; startDate: string; endDate: string; employeeName?: string | null };
const prefix = "/api/accountant/";
function responseFor(page: Page, endpoint: string) {
    return page.waitForResponse(r => r.request().method() === "GET" && new URL(r.url()).pathname === prefix + endpoint);
}
async function read<T>(response: Response): Promise<T[]> {
    expect(response.ok(), `HTTP ${response.status()} for ${new URL(response.url()).pathname}`).toBe(true);
    const data = await response.json();
    expect(Array.isArray(data)).toBe(true);
    return data as T[];
}
async function load<T>(page: Page, path: string, endpoint: string) {
    const pending = responseFor(page, endpoint);
    await page.goto(`/accountant${path}`);
    return read<T>(await pending);
}
async function stat(page: Page, label: string, value: number, selector = ".accountant-stat-card") {
    await expect(page.locator(selector).filter({ has: page.getByText(label, { exact: true }) }).locator("strong")).toHaveText(String(value));
}
async function noErrors(page: Page) {
    await expect(page.locator(".admin-error, .request-error")).toHaveCount(0);
}
async function requests(page: Page) {
    const data = await load<Request>(page, "/requests", "holiday-requests");
    await expect(page.locator(".accountant-request-list")).toBeVisible();
    await expect(page.locator(".accountant-request-card")).toHaveCount(data.length);
    await noErrors(page);
    return data;
}
async function employees(page: Page) {
    const data = await load<Employee>(page, "/employees", "employees");
    await expect(page.getByRole("heading", { name: `${data.length} employees`, exact: true })).toBeVisible();
    await noErrors(page);
    return data;
}
function employeeRows(page: Page) { return page.locator(".accountant-table tbody tr"); }
async function checkEmployees(page: Page, data: Employee[]) {
    await expect(page.getByRole("heading", { name: `${data.length} employees`, exact: true })).toBeVisible();
    if (!data.length) { await expect(page.getByText("No employees match your filters")).toBeVisible(); return; }
    await expect(employeeRows(page)).toHaveCount(data.length);
    for (const [i, e] of data.entries()) {
        const row = employeeRows(page).nth(i);
        await expect(row.locator("td").nth(0)).toContainText(e.fullName);
        await expect(row.locator("td").nth(0)).toContainText(e.email);
        await expect(row.locator("td").nth(1)).toHaveText(e.department || "—");
        await expect(row.locator("td").nth(4)).toHaveText(e.employmentStartDate);
    }
}
async function history(page: Page) {
    const data = await load<Activity>(page, "/history", "decision-history");
    await expect(page.getByRole("heading", { name: `${data.length} activities`, exact: true })).toBeVisible();
    await noErrors(page);
    return data;
}
async function expiry(page: Page) {
    const data = await load<Balance>(page, "/resources", "employees/holiday-balances");
    await expect(page.getByText("Loading holiday balances...", { exact: true })).toHaveCount(0);
    await noErrors(page);
    const limits = await page.evaluate(() => {
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const one = new Date(today); one.setMonth(one.getMonth() + 1);
        const two = new Date(today); two.setMonth(two.getMonth() + 2);
        return [today.getTime(), one.getTime(), two.getTime()];
    });
    const date = (b: Balance) => new Date(`${b.usageEnd}T00:00:00`).getTime();
    const eligible = data.filter(b => b.remainingHours > 0 && date(b) >= limits[0]! && date(b) <= limits[2]!).sort((a,b) => date(a)-date(b));
    return { eligible, oneMonth: limits[1]! };
}
const blockedWrites = new WeakMap<Page, string[]>();

test.describe("Accountant functionality", () => {
    test.skip(!authenticatedTestsEnabled, "Authenticated E2E tests require explicit opt-in");
    test.beforeEach(async ({ page }) => {
        await loginAs(page, "Accountant");
        const attempts: string[] = []; blockedWrites.set(page, attempts);
        await page.route("**/api/**", async route => {
            const method = route.request().method();
            if (["GET", "HEAD", "OPTIONS"].includes(method)) await route.continue();
            else { attempts.push(`${method} ${new URL(route.request().url()).pathname}`); await route.abort(); }
        });
    });
    test.afterEach(async ({ page }) => { expect(blockedWrites.get(page) ?? [], "Unexpected API mutation attempts").toEqual([]); });

    test("Dashboard retrieves and displays statistics", async ({ page }) => {
        const e = responseFor(page, "employees");
        const r = responseFor(page, "holiday-requests");
        const b = responseFor(page, "employees/holiday-balances");
        await page.goto("/accountant");
        const [er, rr, br] = await Promise.all([e,r,b]);
        const [staff, pending, balances] = await Promise.all([read<Employee>(er), read<Request>(rr), read<Balance>(br)]);
        expect(new URL(rr.url()).searchParams.get("status")).toBe("Pending");
        const [today, limit] = await page.evaluate(() => { const d = new Date(); const t = d.toISOString().slice(0,10); d.setDate(d.getDate()+90); return [t,d.toISOString().slice(0,10)]; });
        await stat(page, "Employees", staff.length);
        await stat(page, "Pending holiday requests", pending.length);
        await stat(page, "Upcoming expiry", balances.filter(x => x.remainingHours > 0 && x.usageEnd >= today! && x.usageEnd <= limit!).length);
        await expect(page.locator(".accountant-action-row")).toHaveCount(Math.min(5,pending.length));
        await noErrors(page);
    });
    test("Dashboard displays Accountant tool navigation", async ({ page }) => {
        const links = page.locator(".admin-quick-links");
        await expect(page.getByRole("heading", { name: "Accountant tools" })).toBeVisible();
        for (const [label,path] of [["Review requests","requests"],["Employees","employees"],["Expiring holiday","resources"],["Activity history","history"]]) {
            await expect(links.getByRole("link", { name: new RegExp(label!) })).toHaveAttribute("href", `/accountant/${path}`);
        }
    });
    test("Holiday request retrieval and display", async ({ page }) => {
        const data = await requests(page);
        for (const [i,r] of data.entries()) {
            const card = page.locator(".accountant-request-card").nth(i);
            await expect(card.getByRole("heading", { name: r.employeeName, exact: true })).toBeVisible();
            await expect(card.locator(".status-pill")).toHaveText(r.status);
            await expect(card).toContainText(`${Number(r.requestedHours).toFixed(2)} hours`);
        }
        if (!data.length) await expect(page.getByText("No requests in this category")).toBeVisible();
    });
    test("Holiday request category filtering", async ({ page }) => {
        const data = await requests(page);
        const filters = page.getByRole("group", { name: "Filter requests" });
        for (const label of ["Holiday","Transfer","All"]) {
            const button = filters.getByRole("button", { name: label, exact: true });
            await button.click(); await expect(button).toHaveAttribute("aria-pressed","true");
            await expect(page.locator(".accountant-request-card")).toHaveCount(label === "Transfer" ? 0 : data.length);
            if (label === "Transfer") await expect(page.getByText("Transfer requests are not available yet")).toBeVisible();
        }
    });
    test("Pending requests display approval and decline controls", async ({ page }) => {
        const data = await requests(page);
        test.skip(!data.some(r => r.status === "Pending"), "No existing pending requests");
        for (const [i,r] of data.entries()) {
            const card = page.locator(".accountant-request-card").nth(i);
            for (const name of ["Approve","Decline"]) {
                const button = card.getByRole("button", { name, exact: true });
                if (r.status === "Pending") await expect(button).toBeEnabled(); else await expect(button).toHaveCount(0);
            }
            if (r.status === "Pending") await expect(card.getByLabel("Comment (required when declining)")).toHaveAttribute("maxlength","1000");
        }
    });
    test("Declining without a required comment prevents submission", async ({ page }) => {
        const data = await requests(page);
        const index = data.findIndex(r => r.status === "Pending");
        test.skip(index < 0, "No existing pending requests");
        const card = page.locator(".accountant-request-card").nth(index);
        await card.getByLabel("Comment (required when declining)").fill("   ");
        await card.getByRole("button", { name: "Decline", exact: true }).click();
        await expect(card.getByRole("alert")).toHaveText("If declining, please provide a comment explaining the reason.");
        await expect(card.locator(".status-pill")).toHaveText("Pending");
    });
    test("Employee information retrieval and display", async ({ page }) => { await checkEmployees(page, await employees(page)); });
    test("Employee filtering by department", async ({ page }) => {
        const data = await employees(page);
        const department = data.find(e => e.department)?.department;
        test.skip(!department, "No existing employee departments");
        await page.getByRole("combobox", { name: /^Department/ }).selectOption(department!);
        await checkEmployees(page, data.filter(e => e.department === department));
    });
    test("Employee searching by name or email", async ({ page }) => {
        const data = await employees(page);
        test.skip(!data.length, "No existing employees");
        const search = page.getByPlaceholder("Name or email");
        for (const query of [data[0]!.fullName, data[0]!.email, `e2e-no-match-${crypto.randomUUID()}`]) {
            await search.fill(query);
            await checkEmployees(page, data.filter(e => e.fullName.toLowerCase().includes(query.toLowerCase()) || e.email.toLowerCase().includes(query.toLowerCase())));
        }
    });
    test("Employee working schedule retrieval", async ({ page }) => {
        const responses = new Map<string, Response>();
        page.on("response", r => { const path = new URL(r.url()).pathname; if (r.request().method() === "GET" && /^\/api\/accountant\/employees\/[^/]+\/working-schedules$/.test(path)) responses.set(path,r); });
        const data = await employees(page);
        test.skip(!data.length, "No existing employees");
        const today = await page.evaluate(() => new Date().toISOString().slice(0,10));
        for (const [i,e] of data.entries()) {
            const response = responses.get(`${prefix}employees/${e.id}/working-schedules`);
            expect(response, `Missing schedule response for employee ${e.id}`).toBeDefined();
            const schedules = await read<Schedule>(response!);
            const current = schedules.filter(s => s.effectiveFrom <= today).sort((a,b) => b.effectiveFrom.localeCompare(a.effectiveFrom))[0];
            const row = employeeRows(page).nth(i);
            const summary = current?.workingDays.length ? [...current.workingDays].sort((a,b) => a.weekday-b.weekday).map(d => `${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][d.weekday-1] ?? "Day"} ${d.startTime.slice(0,5)}–${d.endTime.slice(0,5)}`).join(" · ") : "No schedule registered";
            await expect(row.locator("td").nth(2)).toHaveText(summary);
            await expect(row.locator("td").nth(3)).toHaveText(current ? `${Number(current.weeklyHours).toFixed(2)} h` : "—");
        }
    });
    test("Expiring holiday balance retrieval", async ({ page }) => {
        const { eligible } = await expiry(page);
        const rows = employeeRows(page);
        await expect(rows).toHaveCount(eligible.length);
        if (!eligible.length) await expect(page.getByText(/No holiday balances are due to expire/)).toBeVisible();
        for (const [i,b] of eligible.entries()) {
            await expect(rows.nth(i).locator("td").nth(0)).toHaveText(b.employeeName);
            await expect(rows.nth(i).locator("td").nth(1)).toHaveText(b.accountType);
            await expect(rows.nth(i).locator("td").nth(2)).toHaveText(`${b.remainingHours.toFixed(2)} hours`);
        }
    });
    test("Expiring holiday automatic filtering and follow-up", async ({ page }) => {
        const { eligible, oneMonth } = await expiry(page);
        await expect(employeeRows(page)).toHaveCount(eligible.length);
        for (const [i,b] of eligible.entries()) {
            const row = employeeRows(page).nth(i);
            const date = new Date(`${b.usageEnd}T00:00:00`);
            await expect(row.locator("td").nth(3)).toHaveText(date.toLocaleDateString("en-GB", {day:"numeric",month:"long",year:"numeric"}));
            await expect(row.locator("td").nth(4)).toHaveText(date.getTime() <= oneMonth ? "Prioritise holiday planning" : "Review planned holiday");
        }
        if (!eligible.length) await expect(page.getByText(/No holiday balances are due to expire/)).toBeVisible();
    });
    test("Decision history retrieval and display", async ({ page }) => {
        const data = await history(page);
        const items = page.locator(".history-item"); await expect(items).toHaveCount(data.length);
        for (const [i,a] of data.entries()) {
            await expect(items.nth(i)).toContainText(a.employeeName);
            await expect(items.nth(i)).toContainText(`Decision by: ${a.decidedBy}`);
            await expect(items.nth(i).locator(".status-pill")).toHaveText(a.status);
            if (a.declineComment) await expect(items.nth(i)).toContainText(a.declineComment);
        }
        if (!data.length) await expect(page.getByText("No recorded decisions match this filter")).toBeVisible();
    });
    test("Decision history filtering", async ({ page }) => {
        const data = await history(page);
        for (const status of ["Approved","Declined","All"]) {
            const button = page.getByRole("group", { name: "Filter activity history" }).getByRole("button", { name: status, exact: true });
            await button.click(); await expect(button).toHaveAttribute("aria-pressed","true");
            const expected = data.filter(a => status === "All" || a.status === status);
            await expect(page.locator(".history-item")).toHaveCount(expected.length);
            for (const [i,a] of expected.entries()) await expect(page.locator(".history-item").nth(i).locator(".status-pill")).toHaveText(a.status);
        }
    });
    test("Accountant calendar retrieval and navigation", async ({ page }) => {
        const e = responseFor(page,"employees"); const c = responseFor(page,"calendar-events");
        await page.goto("/accountant/calendar");
        const [er,cr] = await Promise.all([e,c]);
        const [staff,events] = await Promise.all([read<Employee>(er),read<Event>(cr)]);
        const today = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; });
        const away = new Set(events.filter(e => e.type === "approved" && e.employeeName?.trim() && e.startDate <= today && e.endDate >= today).map(e => e.employeeName!.trim())).size;
        await stat(page,"Total employees",staff.length,".calendar-summary .summary-card");
        await stat(page,"Employees away",away,".calendar-summary .summary-card");
        await stat(page,"Employees present",Math.max(0,staff.length-away),".calendar-summary .summary-card");
        await expect(page.locator(".calendar-grid .calendar-day")).toHaveCount(42);
        const months = await page.evaluate(() => { const d = new Date(); return [0,1,-1].map(n => new Date(d.getFullYear(),d.getMonth()+n,1).toLocaleDateString("en-GB",{month:"long",year:"numeric"})); });
        const heading = page.locator(".calendar-header h3");
        await expect(heading).toHaveText(months[0]!);
        await page.getByRole("button",{name:"Next month"}).click(); await expect(heading).toHaveText(months[1]!);
        await page.getByRole("button",{name:"Previous month"}).click(); await page.getByRole("button",{name:"Previous month"}).click(); await expect(heading).toHaveText(months[2]!);
        await page.getByRole("button",{name:"Today",exact:true}).click(); await expect(heading).toHaveText(months[0]!);
    });
});
