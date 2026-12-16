/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

export interface CreateEmployeeRequest {
  email: string;
  fullName: string;
  password: string;
  role: string;
  department: string;
  /** @format date */
  employmentStartDate: string;
  workingDays: WorkingDayInput[];
}

export interface CreateHolidayRuleRequest {
  /** @format date */
  effectiveFrom?: null | string;
  /**
   * @format double
   * @pattern ^-?(?:0|[1-9]\d*)(?:\.\d+)?$
   */
  weeks1To5DaysPerMonth?: null | number | string;
  /**
   * @format double
   * @pattern ^-?(?:0|[1-9]\d*)(?:\.\d+)?$
   */
  week6HoursPerMonth?: null | number | string;
  /**
   * @format double
   * @pattern ^-?(?:0|[1-9]\d*)(?:\.\d+)?$
   */
  fullTimeWeeklyHours?: null | number | string;
  week6Enabled?: null | boolean;
  /**
   * @format int32
   * @pattern ^-?(?:0|[1-9]\d*)$
   */
  weeks1To5EarningStartMonth?: null | number | string;
  /**
   * @format int32
   * @pattern ^-?(?:0|[1-9]\d*)$
   */
  weeks1To5UsageMonths?: null | number | string;
  /**
   * @format int32
   * @pattern ^-?(?:0|[1-9]\d*)$
   */
  week6EarningStartMonth?: null | number | string;
  /**
   * @format int32
   * @pattern ^-?(?:0|[1-9]\d*)$
   */
  week6UsageOffsetMonths?: null | number | string;
  /**
   * @format int32
   * @pattern ^-?(?:0|[1-9]\d*)$
   */
  week6UsageMonths?: null | number | string;
  /**
   * @format int32
   * @pattern ^-?(?:0|[1-9]\d*)$
   */
  mainHolidayWorkingDays?: null | number | string;
  /**
   * @format int32
   * @pattern ^-?(?:0|[1-9]\d*)$
   */
  mainHolidayStartMonth?: null | number | string;
  /**
   * @format int32
   * @pattern ^-?(?:0|[1-9]\d*)$
   */
  mainHolidayEndMonth?: null | number | string;
  /**
   * @format int32
   * @pattern ^-?(?:0|[1-9]\d*)$
   */
  mainHolidayNoticeMonths?: null | number | string;
  /**
   * @format int32
   * @pattern ^-?(?:0|[1-9]\d*)$
   */
  otherHolidayNoticeMonths?: null | number | string;
  /**
   * @format double
   * @pattern ^-?(?:0|[1-9]\d*)(?:\.\d+)?$
   */
  weeks1To5MaxDebtWeeks?: null | number | string;
}

export interface CreateNonWorkingDayRequest {
  /** @format date */
  calendarDate: null | string;
  name: null | string;
  kind: null | string;
}

export interface CreateWorkingScheduleRequest {
  /** @format date */
  effectiveFrom: string;
  workingDays: WorkingDayInput[];
}

export interface DeclineHolidayRequestBody {
  comment: null | string;
}

export interface EmployeeHolidayRequestDetails {
  /** @format uuid */
  id: string;
  accountType: string;
  /** @format date */
  startDate: string;
  /** @format date */
  endDate: string;
  /**
   * @format double
   * @pattern ^-?(?:0|[1-9]\d*)(?:\.\d+)?$
   */
  requestedHours: number | string;
  status: string;
  declineComment: null | string;
  /** @format date-time */
  createdAtUtc: string;
  /** @format date-time */
  decidedAtUtc: null | string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface SubmitHolidayRequest {
  accountType: string;
  /** @format date */
  startDate: string;
  /** @format date */
  endDate: string;
}

export interface SubmittedHolidayRequest {
  /** @format uuid */
  id: string;
  accountType: string;
  /** @format date */
  startDate: string;
  /** @format date */
  endDate: string;
  /**
   * @format double
   * @pattern ^-?(?:0|[1-9]\d*)(?:\.\d+)?$
   */
  requestedHours: number | string;
  status: string;
  warnings: string[];
}

export interface UpdateEmployeeRequest {
  email: string;
  fullName: string;
}

export interface UpdateNonWorkingDayRequest {
  name: null | string;
  kind: null | string;
}

export interface WorkingDayInput {
  /**
   * @format int32
   * @pattern ^-?(?:0|[1-9]\d*)$
   */
  weekday: number | string;
  /** @pattern ^-?(\d+\.)?\d{2}:\d{2}:\d{2}(\.\d{1,7})?$ */
  startTime: string;
  /** @pattern ^-?(\d+\.)?\d{2}:\d{2}:\d{2}(\.\d{1,7})?$ */
  endTime: string;
}

export type QueryParamsType = Record<string | number, any>;
export type ResponseFormat = keyof Omit<Body, "body" | "bodyUsed">;

export interface FullRequestParams extends Omit<RequestInit, "body"> {
  /** set parameter to `true` for call `securityWorker` for this request */
  secure?: boolean;
  /** request path */
  path: string;
  /** content type of request body */
  type?: ContentType;
  /** query params */
  query?: QueryParamsType;
  /** format of response (i.e. response.json() -> format: "json") */
  format?: ResponseFormat;
  /** request body */
  body?: unknown;
  /** base url */
  baseUrl?: string;
  /** request cancellation token */
  cancelToken?: CancelToken;
}

export type RequestParams = Omit<
  FullRequestParams,
  "body" | "method" | "query" | "path"
>;

export interface ApiConfig<SecurityDataType = unknown> {
  baseUrl?: string;
  baseApiParams?: Omit<RequestParams, "baseUrl" | "cancelToken" | "signal">;
  securityWorker?: (
    securityData: SecurityDataType | null,
  ) => Promise<RequestParams | void> | RequestParams | void;
  customFetch?: typeof fetch;
}

export interface HttpResponse<D extends unknown, E extends unknown = unknown>
  extends Response {
  data: D;
  error: E;
}

type CancelToken = Symbol | string | number;

export enum ContentType {
  Json = "application/json",
  JsonApi = "application/vnd.api+json",
  FormData = "multipart/form-data",
  UrlEncoded = "application/x-www-form-urlencoded",
  Text = "text/plain",
}

export class HttpClient<SecurityDataType = unknown> {
  public baseUrl: string = "http://localhost:5039/";
  private securityData: SecurityDataType | null = null;
  private securityWorker?: ApiConfig<SecurityDataType>["securityWorker"];
  private abortControllers = new Map<CancelToken, AbortController>();
  private customFetch = (...fetchParams: Parameters<typeof fetch>) =>
    fetch(...fetchParams);

  private baseApiParams: RequestParams = {
    credentials: "same-origin",
    headers: {},
    redirect: "follow",
    referrerPolicy: "no-referrer",
  };

  constructor(apiConfig: ApiConfig<SecurityDataType> = {}) {
    Object.assign(this, apiConfig);
  }

  public setSecurityData = (data: SecurityDataType | null) => {
    this.securityData = data;
  };

  protected encodeQueryParam(key: string, value: any) {
    const encodedKey = encodeURIComponent(key);
    return `${encodedKey}=${encodeURIComponent(typeof value === "number" ? value : `${value}`)}`;
  }

  protected addQueryParam(query: QueryParamsType, key: string) {
    return this.encodeQueryParam(key, query[key]);
  }

  protected addArrayQueryParam(query: QueryParamsType, key: string) {
    const value = query[key];
    return value.map((v: any) => this.encodeQueryParam(key, v)).join("&");
  }

  protected toQueryString(rawQuery?: QueryParamsType): string {
    const query = rawQuery || {};
    const keys = Object.keys(query).filter(
      (key) => "undefined" !== typeof query[key],
    );
    return keys
      .map((key) =>
        Array.isArray(query[key])
          ? this.addArrayQueryParam(query, key)
          : this.addQueryParam(query, key),
      )
      .join("&");
  }

  protected addQueryParams(rawQuery?: QueryParamsType): string {
    const queryString = this.toQueryString(rawQuery);
    return queryString ? `?${queryString}` : "";
  }

  private contentFormatters: Record<ContentType, (input: any) => any> = {
    [ContentType.Json]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string")
        ? JSON.stringify(input)
        : input,
    [ContentType.JsonApi]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string")
        ? JSON.stringify(input)
        : input,
    [ContentType.Text]: (input: any) =>
      input !== null && typeof input !== "string"
        ? JSON.stringify(input)
        : input,
    [ContentType.FormData]: (input: any) => {
      if (input instanceof FormData) {
        return input;
      }

      return Object.keys(input || {}).reduce((formData, key) => {
        const property = input[key];
        formData.append(
          key,
          property instanceof Blob
            ? property
            : typeof property === "object" && property !== null
              ? JSON.stringify(property)
              : `${property}`,
        );
        return formData;
      }, new FormData());
    },
    [ContentType.UrlEncoded]: (input: any) => this.toQueryString(input),
  };

  protected mergeRequestParams(
    params1: RequestParams,
    params2?: RequestParams,
  ): RequestParams {
    return {
      ...this.baseApiParams,
      ...params1,
      ...(params2 || {}),
      headers: {
        ...(this.baseApiParams.headers || {}),
        ...(params1.headers || {}),
        ...((params2 && params2.headers) || {}),
      },
    };
  }

  protected createAbortSignal = (
    cancelToken: CancelToken,
  ): AbortSignal | undefined => {
    if (this.abortControllers.has(cancelToken)) {
      const abortController = this.abortControllers.get(cancelToken);
      if (abortController) {
        return abortController.signal;
      }
      return void 0;
    }

    const abortController = new AbortController();
    this.abortControllers.set(cancelToken, abortController);
    return abortController.signal;
  };

  public abortRequest = (cancelToken: CancelToken) => {
    const abortController = this.abortControllers.get(cancelToken);

    if (abortController) {
      abortController.abort();
      this.abortControllers.delete(cancelToken);
    }
  };

  public request = async <T = any, E = any>({
    body,
    secure,
    path,
    type,
    query,
    format,
    baseUrl,
    cancelToken,
    ...params
  }: FullRequestParams): Promise<HttpResponse<T, E>> => {
    const secureParams =
      ((typeof secure === "boolean" ? secure : this.baseApiParams.secure) &&
        this.securityWorker &&
        (await this.securityWorker(this.securityData))) ||
      {};
    const requestParams = this.mergeRequestParams(params, secureParams);
    const queryString = query && this.toQueryString(query);
    const payloadFormatter = this.contentFormatters[type || ContentType.Json];
    const responseFormat = format || requestParams.format;

    return this.customFetch(
      `${baseUrl || this.baseUrl || ""}${path}${queryString ? `?${queryString}` : ""}`,
      {
        ...requestParams,
        headers: {
          ...(requestParams.headers || {}),
          ...(type && type !== ContentType.FormData
            ? { "Content-Type": type }
            : {}),
        },
        signal:
          (cancelToken
            ? this.createAbortSignal(cancelToken)
            : requestParams.signal) || null,
        body:
          typeof body === "undefined" || body === null
            ? null
            : payloadFormatter(body),
      },
    ).then(async (response) => {
      const r = response as HttpResponse<T, E>;
      r.data = null as unknown as T;
      r.error = null as unknown as E;

      const responseToParse = responseFormat ? response.clone() : response;
      const data = !responseFormat
        ? r
        : await responseToParse[responseFormat]()
            .then((data) => {
              if (r.ok) {
                r.data = data;
              } else {
                r.error = data;
              }
              return r;
            })
            .catch((e) => {
              r.error = e;
              return r;
            });

      if (cancelToken) {
        this.abortControllers.delete(cancelToken);
      }

      if (!response.ok) throw data;
      return data;
    });
  };
}

/**
 * @title API | v1
 * @version 1.0.0
 * @baseUrl http://localhost:5039/
 */
export class Api<
  SecurityDataType extends unknown,
> extends HttpClient<SecurityDataType> {
  api = {
    /**
     * No description
     *
     * @tags API
     * @name Login
     * @summary Authenticate a user and issue a JWT access token.
     * @request POST:/api/auth/login
     */
    login: (data: LoginRequest, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/auth/login`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name GetEmployeeHolidayBalance
     * @summary Get your holiday balances and expiry dates, optionally projected to a future date.
     * @request GET:/api/employee/holiday-balance
     */
    getEmployeeHolidayBalance: (
      query?: {
        /** @format date */
        asOf?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/employee/holiday-balance`,
        method: "GET",
        query: query,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name GetEmployeeHolidayRequests
     * @summary Get your holiday requests, optionally filtered by status, newest first.
     * @request GET:/api/employee/holiday-requests
     */
    getEmployeeHolidayRequests: (
      query?: {
        status?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<EmployeeHolidayRequestDetails[], void>({
        path: `/api/employee/holiday-requests`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name SubmitEmployeeHolidayRequest
     * @summary Submit a holiday request and reserve its hours pending accountant review.
     * @request POST:/api/employee/holiday-requests
     */
    submitEmployeeHolidayRequest: (
      data: SubmitHolidayRequest,
      params: RequestParams = {},
    ) =>
      this.request<SubmittedHolidayRequest, void>({
        path: `/api/employee/holiday-requests`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name PreviewEmployeeHolidayRequest
     * @summary Preview the hours and balance for a holiday request.
     * @request GET:/api/employee/holiday-request-preview
     */
    previewEmployeeHolidayRequest: (
      query: {
        accountType: string;
        /** @format date */
        startDate: string;
        /** @format date */
        endDate: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/employee/holiday-request-preview`,
        method: "GET",
        query: query,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name GetEmployeeHolidayRequest
     * @summary Get one of your holiday requests by ID.
     * @request GET:/api/employee/holiday-requests/{requestId}
     */
    getEmployeeHolidayRequest: (
      requestId: string,
      params: RequestParams = {},
    ) =>
      this.request<EmployeeHolidayRequestDetails, void>({
        path: `/api/employee/holiday-requests/${requestId}`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags API
     * @name EmployeeProfileList
     * @request GET:/api/employee/profile
     */
    employeeProfileList: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/employee/profile`,
        method: "GET",
        ...params,
      }),

    /**
     * No description
     *
     * @tags API
     * @name EmployeeCalendarEventsList
     * @request GET:/api/employee/calendar-events
     */
    employeeCalendarEventsList: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/employee/calendar-events`,
        method: "GET",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Accountant
     * @name GetHolidayRequests
     * @summary List holiday requests, optionally filtered by status.
     * @request GET:/api/accountant/holiday-requests
     */
    getHolidayRequests: (
      query?: {
        status?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/accountant/holiday-requests`,
        method: "GET",
        query: query,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Accountant
     * @name GetHolidayRequest
     * @summary Get the details of one holiday request.
     * @request GET:/api/accountant/holiday-requests/{requestId}
     */
    getHolidayRequest: (requestId: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/accountant/holiday-requests/${requestId}`,
        method: "GET",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Accountant
     * @name GetAccountantEmployeeHolidayBalances
     * @summary Retrieve calculated holiday balances and expiry dates for all employees.
     * @request GET:/api/accountant/employees/holiday-balances
     */
    getAccountantEmployeeHolidayBalances: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/accountant/employees/holiday-balances`,
        method: "GET",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Accountant
     * @name AccountantApprovedAllocationsList
     * @request GET:/api/accountant/approved-allocations
     */
    accountantApprovedAllocationsList: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/accountant/approved-allocations`,
        method: "GET",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Accountant
     * @name AccountantDecisionHistoryList
     * @request GET:/api/accountant/decision-history
     */
    accountantDecisionHistoryList: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/accountant/decision-history`,
        method: "GET",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Accountant
     * @name GetAccountantEmployees
     * @summary List employee accounts visible to accountants
     * @request GET:/api/accountant/employees
     */
    getAccountantEmployees: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/accountant/employees`,
        method: "GET",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Accountant
     * @name GetAccountantEmployeeSchedules
     * @summary Retrieve an employee's working schedule history
     * @request GET:/api/accountant/employees/{employeeId}/working-schedules
     */
    getAccountantEmployeeSchedules: (
      employeeId: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/accountant/employees/${employeeId}/working-schedules`,
        method: "GET",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Accountant
     * @name GetAccountantCalendarEvents
     * @summary Retrieve company holidays and employee holiday requests
     * @request GET:/api/accountant/calendar-events
     */
    getAccountantCalendarEvents: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/accountant/calendar-events`,
        method: "GET",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Accountant
     * @name ApproveHolidayRequest
     * @summary Approve a pending holiday request.
     * @request POST:/api/accountant/holiday-requests/{requestId}/approve
     */
    approveHolidayRequest: (requestId: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/accountant/holiday-requests/${requestId}/approve`,
        method: "POST",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Accountant
     * @name DeclineHolidayRequest
     * @summary Decline a pending holiday request and save a comment explaining the reason for the decline
     * @request POST:/api/accountant/holiday-requests/{requestId}/decline
     */
    declineHolidayRequest: (
      requestId: string,
      data: DeclineHolidayRequestBody,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/accountant/holiday-requests/${requestId}/decline`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Admin
     * @name AdminEmployeesList
     * @request GET:/api/admin/employees
     */
    adminEmployeesList: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/admin/employees`,
        method: "GET",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Admin
     * @name AdminEmployeesCreate
     * @request POST:/api/admin/employees
     */
    adminEmployeesCreate: (
      data: CreateEmployeeRequest,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/admin/employees`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Admin
     * @name AdminEmployeesDetail
     * @request GET:/api/admin/employees/{employeeId}
     */
    adminEmployeesDetail: (employeeId: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/admin/employees/${employeeId}`,
        method: "GET",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Admin
     * @name AdminEmployeesUpdate
     * @request PUT:/api/admin/employees/{employeeId}
     */
    adminEmployeesUpdate: (
      employeeId: string,
      data: UpdateEmployeeRequest,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/admin/employees/${employeeId}`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Admin
     * @name AdminEmployeesWorkingSchedulesList
     * @request GET:/api/admin/employees/{employeeId}/working-schedules
     */
    adminEmployeesWorkingSchedulesList: (
      employeeId: string,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/admin/employees/${employeeId}/working-schedules`,
        method: "GET",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Admin
     * @name AdminEmployeesWorkingSchedulesCreate
     * @request POST:/api/admin/employees/{employeeId}/working-schedules
     */
    adminEmployeesWorkingSchedulesCreate: (
      employeeId: string,
      data: CreateWorkingScheduleRequest,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/admin/employees/${employeeId}/working-schedules`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Admin
     * @name ListHolidayRules
     * @request GET:/api/admin/holiday-rules
     */
    listHolidayRules: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/admin/holiday-rules`,
        method: "GET",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Admin
     * @name CreateHolidayRule
     * @request POST:/api/admin/holiday-rules
     */
    createHolidayRule: (
      data: CreateHolidayRuleRequest,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/admin/holiday-rules`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Admin
     * @name GetCurrentHolidayRules
     * @request GET:/api/admin/holiday-rules/current
     */
    getCurrentHolidayRules: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/admin/holiday-rules/current`,
        method: "GET",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Admin
     * @name GetHolidayRule
     * @request GET:/api/admin/holiday-rules/{ruleId}
     */
    getHolidayRule: (ruleId: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/admin/holiday-rules/${ruleId}`,
        method: "GET",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Admin
     * @name ListNonWorkingDays
     * @request GET:/api/admin/non-working-days
     */
    listNonWorkingDays: (
      query?: {
        /** @format date */
        from?: string;
        /** @format date */
        to?: string;
        /** @format date */
        asOf?: string;
        includeHistory?: boolean;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/admin/non-working-days`,
        method: "GET",
        query: query,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Admin
     * @name CreateNonWorkingDay
     * @request POST:/api/admin/non-working-days
     */
    createNonWorkingDay: (
      data: CreateNonWorkingDayRequest,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/admin/non-working-days`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Admin
     * @name GetNonWorkingDay
     * @request GET:/api/admin/non-working-days/{id}
     */
    getNonWorkingDay: (id: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/admin/non-working-days/${id}`,
        method: "GET",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Admin
     * @name UpdateNonWorkingDay
     * @request PUT:/api/admin/non-working-days/{id}
     */
    updateNonWorkingDay: (
      id: string,
      data: UpdateNonWorkingDayRequest,
      params: RequestParams = {},
    ) =>
      this.request<void, any>({
        path: `/api/admin/non-working-days/${id}`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Admin
     * @name RemoveNonWorkingDay
     * @request DELETE:/api/admin/non-working-days/{id}
     */
    removeNonWorkingDay: (id: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/admin/non-working-days/${id}`,
        method: "DELETE",
        ...params,
      }),
  };
}
