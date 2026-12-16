import {useEffect, useState} from "react";
import {apiRequest} from "../api";

type CalendarView = "company" | "personal";
type SummaryEventType = "approved" | "company-holiday" | "pending";

type CalendarEventType =
    | "company-holiday"
    | "approved"
    | "pending"
    | "completed"
    | "rejected"
    | "cancelled";

interface CalendarEvent {
    id: string;
    startDate: string;
    endDate: string;
    title: string;
    type: CalendarEventType;
    employeeName?: string;
    hours?: number;
}

interface CalendarDay {
    date: Date;
    dateKey: string;
    isCurrentMonth: boolean;
    isToday: boolean;
}

type CalendarPageProps = {
    accountantView?: boolean;
};

const eventLabels: Record<CalendarEventType, string> = {
    "company-holiday": "Company holiday",
    approved: "Approved holiday",
    pending: "Pending request",
    completed: "Completed holiday",
    rejected: "Rejected request",
    cancelled: "Cancelled request",
};

function formatDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function addDays(date: Date, amount: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + amount);
    return result;
}

function getCalendarDays(year: number, month: number): CalendarDay[] {
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const startDate = new Date(year, month, 1 - startOffset);
    const todayKey = formatDateKey(new Date());

    return Array.from({length: 42}, (_, index) => {
        const date = addDays(startDate, index);
        const dateKey = formatDateKey(date);

        return {
            date,
            dateKey,
            isCurrentMonth: date.getMonth() === month,
            isToday: dateKey === todayKey,
        };
    });
}

function CalendarPage({accountantView = false}: CalendarPageProps) {
    const [view, setView] = useState<CalendarView>("company");
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(
        formatDateKey(new Date())
    );

    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [employeeCount, setEmployeeCount] = useState(0);

    const [calendarLoading, setCalendarLoading] = useState(accountantView);
    const [calendarError, setCalendarError] = useState("");

    const [summaryListType, setSummaryListType] =
        useState<SummaryEventType | null>(null);


    useEffect(() => {
        let cancelled = false;

        async function loadCalendar() {
            setCalendarLoading(true);
            setCalendarError("");

            try {
                if (accountantView) {
                    const [calendarResponse, employeeResponse] =
                        await Promise.all([
                            apiRequest("/api/accountant/calendar-events"),
                            apiRequest("/api/accountant/employees"),
                        ]);

                    if (!calendarResponse.ok) {
                        throw new Error("Could not load company calendar.");
                    }

                    if (!employeeResponse.ok) {
                        throw new Error("Could not load employees.");
                    }

                    const calendarData: CalendarEvent[] =
                        await calendarResponse.json();

                    const employeeData: { id: string }[] =
                        await employeeResponse.json();

                    if (!cancelled) {
                        setEvents(calendarData);
                        setEmployeeCount(employeeData.length);
                    }
                } else {
                    const response = await apiRequest(
                        "/api/employee/calendar-events"
                    );

                    if (!response.ok) {
                        throw new Error("Could not load your calendar.");
                    }

                    const data: CalendarEvent[] =
                        await response.json();

                    if (!cancelled) {
                        setEvents(data);
                        setEmployeeCount(0);
                    }
                }
            } catch (error) {
                if (!cancelled) {
                    setCalendarError(
                        error instanceof Error
                            ? error.message
                            : "Could not load calendar information."
                    );
                }
            } finally {
                if (!cancelled) {
                    setCalendarLoading(false);
                }
            }
        }

        void loadCalendar();

        return () => {
            cancelled = true;
        };
    }, [accountantView]);

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const calendarDays = getCalendarDays(year, month);

    const monthName = currentDate.toLocaleDateString("en-GB", {
        month: "long",
        year: "numeric",
    });

    function changeMonth(amount: number) {
        const newDate = new Date(year, month + amount, 1);

        setCurrentDate(newDate);
        setSelectedDate(formatDateKey(newDate));
        setSummaryListType(null);
    }

    function goToToday() {
        const today = new Date();

        setCurrentDate(today);
        setSelectedDate(formatDateKey(today));
        setSummaryListType(null);
    }

    function isEventOnDate(
        event: CalendarEvent,
        dateKey: string
    ): boolean {
        return (
            event.startDate <= dateKey &&
            event.endDate >= dateKey
        );
    }

    function isEventVisible(event: CalendarEvent): boolean {
        if (view === "company") {
            return (
                event.type === "company-holiday" ||
                event.type === "approved"
            );
        }

        if (event.type === "company-holiday") {
            return true;
        }

        return !event.employeeName;
    }

    function getEventsForDate(dateKey: string): CalendarEvent[] {
        return events.filter(
            (event) =>
                isEventVisible(event) &&
                isEventOnDate(event, dateKey)
        );
    }

    function getSummaryEvents(type: SummaryEventType): CalendarEvent[] {
        const monthStart = formatDateKey(new Date(year, month, 1));
        const monthEnd = formatDateKey(new Date(year, month + 1, 0));

        return events
            .filter((event) => {
                const isCorrectType = event.type === type;

                const isPersonalEvent =
                    type === "company-holiday" || !event.employeeName;

                const overlapsMonth =
                    event.startDate <= monthEnd &&
                    event.endDate >= monthStart;

                return (
                    isCorrectType &&
                    isPersonalEvent &&
                    overlapsMonth
                );
            })
            .sort((a, b) =>
                a.startDate.localeCompare(b.startDate)
            );
    }

    function selectSummaryEvent(event: CalendarEvent) {
        const startDate = new Date(`${event.startDate}T12:00:00`);

        setCurrentDate(startDate);
        setSelectedDate(event.startDate);
        setSummaryListType(null);
    }

    function handleSummaryCardClick(type: SummaryEventType) {
        const matchingEvents = getSummaryEvents(type);

        if (matchingEvents.length === 1 && matchingEvents[0]) {
            selectSummaryEvent(matchingEvents[0]);
            return;
        }

        setSummaryListType(type);
    }

    function formatEventDateRange(event: CalendarEvent): string {
        const formatDate = (date: string) =>
            new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
            });

        if (event.startDate === event.endDate) {
            return formatDate(event.startDate);
        }

        return `${formatDate(event.startDate)} – ${formatDate(event.endDate)}`;
    }

    function getAbsenceCount(dateKey: string): number {
        const absentEmployees = new Set(
            events
                .filter(
                    (event) =>
                        event.type === "approved" &&
                        Boolean(event.employeeName?.trim()) &&
                        isEventOnDate(event, dateKey)
                )
                .map((event) => event.employeeName!.trim())
        );

        return absentEmployees.size;
    }

    function getEventSegment(
        event: CalendarEvent,
        dateKey: string
    ): string {
        const starts = event.startDate === dateKey;
        const ends = event.endDate === dateKey;

        if (starts && ends) return "single";
        if (starts) return "start";
        if (ends) return "end";

        return "middle";
    }

    const selectedDateFormatted = new Date(
        `${selectedDate}T12:00:00`
    ).toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });

    const visibleEvents = getEventsForDate(selectedDate);
    const absenceCount = getAbsenceCount(selectedDate);
    const presentCount = Math.max(0, employeeCount - absenceCount);

    return (
        <div className="calendar-page">
            <div className="calendar-intro">
                <div>
                    <span className="eyebrow">HOLIDAY PLANNER</span>
                    <h2>Holiday Calendar</h2>
                    <p>
                        Keep track of company holidays and planned time off
                    </p>
                </div>
            </div>

            {/* Calendar tabs */}
            <div className="calendar-tabs">
                <button
                    type="button"
                    className={
                        view === "company"
                            ? "calendar-tab active"
                            : "calendar-tab"
                    }
                    onClick={() => {
                        setView("company");
                        setSummaryListType(null);
                    }}
                >
                    Company calendar
                </button>

                {!accountantView && (
                    <button
                        type="button"
                        className={
                            view === "personal"
                                ? "calendar-tab active"
                                : "calendar-tab"
                        }
                        onClick={() => {
                            setView("personal");
                            setSummaryListType(null);
                        }}
                    >
                        My calendar
                    </button>
                )}
            </div>

            {/* Company summary */}
            {view === "company" && accountantView && (
                <div className="calendar-summary">
                    <div className="summary-card">
                        <span>Employees away</span>
                        <strong>
                            {calendarLoading ? "—" : absenceCount}
                        </strong>
                        <small>On the selected date</small>
                    </div>

                    <div className="summary-card">
                        <span>Employees present</span>
                        <strong>
                            {calendarLoading ? "—" : presentCount}
                        </strong>
                        <small>On the selected date</small>
                    </div>

                    <div className="summary-card">
                        <span>Total employees</span>
                        <strong>
                            {calendarLoading ? "—" : employeeCount}
                        </strong>
                    </div>
                </div>
            )}

            {/* Personal summary */}
            {view === "personal" && (
                <div className="calendar-summary">

                    <button
                        type="button"
                        className="summary-card summary-card-button"
                        onClick={() => handleSummaryCardClick("pending")}
                        aria-expanded={summaryListType === "pending"}
                    >
                        <span>Pending requests</span>
                        <strong>
                            {getSummaryEvents("pending").length}
                        </strong>
                        <small>This month · Click to view</small>
                    </button>

                    <button
                        type="button"
                        className="summary-card summary-card-button"
                        onClick={() => handleSummaryCardClick("approved")}
                        aria-expanded={summaryListType === "approved"}
                    >
                        <span>Approved holidays</span>
                        <strong>
                            {getSummaryEvents("approved").length}
                        </strong>
                        <small>This month · Click to view</small>
                    </button>

                    <button
                        type="button"
                        className="summary-card summary-card-button"
                        onClick={() =>
                            handleSummaryCardClick("company-holiday")
                        }
                        aria-expanded={
                            summaryListType === "company-holiday"
                        }
                    >
                        <span>Company holidays</span>
                        <strong>
                            {getSummaryEvents("company-holiday").length}
                        </strong>
                        <small>This month · Click to view</small>
                    </button>

                </div>
            )}

            {/* Summary event selection */}
            {view === "personal" && summaryListType !== null && (
                <div className="summary-event-picker">

                    <div className="summary-event-picker-header">
                        <div>
                            <span className="eyebrow">THIS MONTH</span>

                            <h3>
                                {summaryListType === "approved"
                                    ? "Approved holidays"
                                    : summaryListType === "pending"
                                        ? "Pending requests"
                                        : "Company holidays"}
                            </h3>

                            <p>
                                Click one to view it in the calendar
                            </p>
                        </div>

                        <button
                            type="button"
                            className="month-button"
                            onClick={() => setSummaryListType(null)}
                            aria-label="Close event list"
                        >
                            ×
                        </button>
                    </div>

                    {getSummaryEvents(summaryListType).length === 0 ? (
                        <p className="no-events">
                            No matching events this month
                        </p>
                    ) : (
                        <div className="summary-event-list">
                            {getSummaryEvents(summaryListType).map((event) => (
                                <button
                                    type="button"
                                    key={event.id}
                                    className="summary-event-option"
                                    onClick={() => selectSummaryEvent(event)}
                                >
                                    <span
                                        className={`legend-dot ${event.type}`}
                                    />

                                    <span className="summary-event-option-info">
                                        <strong>{event.title}</strong>

                                        <small>
                                            {formatEventDateRange(event)}
                                        </small>
                                    </span>

                                    <span className="summary-event-arrow">
                                        ›
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Calendar */}
            <div className="calendar-container">

                <div className="calendar-main">

                    {/* Month navigation */}
                    <div className="calendar-header">
                        <div>
                            <h3>{monthName}</h3>
                            <span>Select a date to see details</span>
                        </div>

                        <div className="calendar-navigation">
                            <button
                                type="button"
                                onClick={goToToday}
                                className="today-button"
                            >
                                Today
                            </button>

                            <button
                                type="button"
                                onClick={() => changeMonth(-1)}
                                className="month-button"
                                aria-label="Previous month"
                            >
                                ‹
                            </button>

                            <button
                                type="button"
                                onClick={() => changeMonth(1)}
                                className="month-button"
                                aria-label="Next month"
                            >
                                ›
                            </button>
                        </div>
                    </div>

                    {/* Loading and error messages */}
                    {calendarLoading && (
                        <p className="no-events">
                            Loading calendar...
                        </p>
                    )}

                    {calendarError && (
                        <p className="no-events">
                            {calendarError}
                        </p>
                    )}

                    {/* Weekday headings and calendar dates */}
                    <div className="calendar-grid">
                        {[
                            "Monday",
                            "Tuesday",
                            "Wednesday",
                            "Thursday",
                            "Friday",
                            "Saturday",
                            "Sunday",
                        ].map((day) => (
                            <div
                                className="calendar-weekday"
                                key={day}
                            >
                                {day.slice(0, 3)}
                            </div>
                        ))}

                        {calendarDays.map((day) => {
                            const dayEvents = getEventsForDate(day.dateKey);
                            const isSelected = selectedDate === day.dateKey;

                            return (
                                <button
                                    type="button"
                                    key={day.dateKey}
                                    className={[
                                        "calendar-day",
                                        !day.isCurrentMonth
                                            ? "outside-month"
                                            : "",
                                        day.isToday ? "today" : "",
                                        isSelected ? "selected" : "",
                                    ].join(" ")}
                                    onClick={() =>
                                        setSelectedDate(day.dateKey)
                                    }
                                >
                                    <span className="calendar-day-number">
                                        {day.date.getDate()}
                                    </span>

                                    {view === "company" &&
                                        accountantView &&
                                        getAbsenceCount(day.dateKey) > 0 && (
                                            <span className="absence-count">
                                                {getAbsenceCount(day.dateKey)} away
                                            </span>
                                        )}

                                    <div className="calendar-day-events">
                                        {dayEvents.map((event) => {
                                            const segment = getEventSegment(
                                                event,
                                                day.dateKey
                                            );

                                            const eventTitle =
                                                view === "company"
                                                    ? event.type === "company-holiday"
                                                        ? event.title
                                                        : event.employeeName ?? "Holiday"
                                                    : eventLabels[event.type];

                                            return (
                                                <span
                                                    key={event.id}
                                                    title={`${eventTitle}: ${event.startDate} – ${event.endDate}`}
                                                    className={[
                                                        "event-dot",
                                                        event.type,
                                                        `segment-${segment}`,
                                                    ].join(" ")}
                                                >
                                                    {segment === "start" ||
                                                    segment === "single"
                                                        ? eventTitle
                                                        : "\u00A0"}
                                                </span>
                                            );
                                        })}
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Legend */}
                    <div className="calendar-legend">
                        {view === "company" ? (
                            <>
                                <span>
                                    <i className="legend-dot company-holiday"/>
                                    Company holiday
                                </span>

                                <span>
                                    <i className="legend-dot approved"/>
                                    Approved holiday
                                </span>
                            </>
                        ) : (
                            <>
                                <span>
                                    <i className="legend-dot company-holiday"/>
                                    Company holiday
                                </span>

                                <span>
                                    <i className="legend-dot pending"/>
                                    Pending
                                </span>

                                <span>
                                    <i className="legend-dot approved"/>
                                    Approved
                                </span>

                                <span>
                                    <i className="legend-dot completed"/>
                                    Completed
                                </span>

                                <span>
                                    <i className="legend-dot rejected"/>
                                    Rejected
                                </span>

                                <span>
                                    <i className="legend-dot cancelled"/>
                                    Cancelled
                                </span>
                            </>
                        )}
                    </div>
                </div>

                {/* Selected date details */}
                <aside className="calendar-details">
                    <span className="eyebrow">SELECTED DATE</span>

                    <h3>{selectedDateFormatted}</h3>

                    {view === "company" && accountantView && (
                        <div className="daily-stats">
                            <div>
                                <span>Employees away</span>
                                <strong>
                                    {calendarLoading ? "—" : absenceCount}
                                </strong>
                            </div>

                            <div>
                                <span>Employees present</span>
                                <strong>
                                    {calendarLoading ? "—" : presentCount}
                                </strong>
                            </div>
                        </div>
                    )}

                    <div className="details-divider"/>

                    <h4>
                        {view === "company"
                            ? "Company schedule"
                            : "My holiday activity"}
                    </h4>

                    {calendarLoading ? (
                        <p className="no-events">
                            Loading events...
                        </p>
                    ) : calendarError ? (
                        <p className="no-events">
                            Could not load calendar events.
                        </p>
                    ) : visibleEvents.length === 0 ? (
                        <p className="no-events">
                            No calendar events for this date.
                        </p>
                    ) : (
                        <div className="details-event-list">
                            {visibleEvents.map((event) => (
                                <div
                                    className="details-event"
                                    key={event.id}
                                >
                                    <span
                                        className={`legend-dot ${event.type}`}
                                    />

                                    <div>
                                        <strong>
                                            {view === "company"
                                                ? event.type === "company-holiday"
                                                    ? event.title
                                                    : event.employeeName ?? "Holiday"
                                                : eventLabels[event.type]}
                                        </strong>

                                        {view === "personal" &&
                                            event.hours !== undefined && (
                                                <span>
                                                    {event.hours.toFixed(2)} hours
                                                </span>
                                            )}

                                        {event.startDate !== event.endDate && (
                                            <span>
                                                {event.startDate} – {event.endDate}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </aside>
            </div>
        </div>
    );
}

export default CalendarPage;

