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

import type {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  HeadersDefaults,
  ResponseType,
} from "axios";
import axios from "axios";

export type QueryParamsType = Record<string | number, any>;

export interface FullRequestParams
  extends Omit<AxiosRequestConfig, "data" | "params" | "url" | "responseType"> {
  /** set parameter to `true` for call `securityWorker` for this request */
  secure?: boolean;
  /** request path */
  path: string;
  /** content type of request body */
  type?: ContentType;
  /** query params */
  query?: QueryParamsType;
  /** format of response (i.e. response.json() -> format: "json") */
  format?: ResponseType;
  /** request body */
  body?: unknown;
}

export type RequestParams = Omit<
  FullRequestParams,
  "body" | "method" | "query" | "path"
>;

export interface ApiConfig<SecurityDataType = unknown>
  extends Omit<AxiosRequestConfig, "data" | "cancelToken"> {
  securityWorker?: (
    securityData: SecurityDataType | null,
  ) => Promise<AxiosRequestConfig | void> | AxiosRequestConfig | void;
  secure?: boolean;
  format?: ResponseType;
}

export enum ContentType {
  Json = "application/json",
  JsonApi = "application/vnd.api+json",
  FormData = "multipart/form-data",
  UrlEncoded = "application/x-www-form-urlencoded",
  Text = "text/plain",
}

export class HttpClient<SecurityDataType = unknown> {
  public instance: AxiosInstance;
  private securityData: SecurityDataType | null = null;
  private securityWorker?: ApiConfig<SecurityDataType>["securityWorker"];
  private secure?: boolean;
  private format?: ResponseType;

  constructor({
    securityWorker,
    secure,
    format,
    ...axiosConfig
  }: ApiConfig<SecurityDataType> = {}) {
    this.instance = axios.create({
      ...axiosConfig,
      baseURL: axiosConfig.baseURL || "http://localhost:5039/",
    });
    this.secure = secure;
    this.format = format;
    this.securityWorker = securityWorker;
  }

  public setSecurityData = (data: SecurityDataType | null) => {
    this.securityData = data;
  };

  protected mergeRequestParams(
    params1: AxiosRequestConfig,
    params2?: AxiosRequestConfig,
  ): AxiosRequestConfig {
    const method = params1.method || (params2 && params2.method);

    return {
      ...this.instance.defaults,
      ...params1,
      ...(params2 || {}),
      headers: {
        ...((method &&
          this.instance.defaults.headers[
            method.toLowerCase() as keyof HeadersDefaults
          ]) ||
          {}),
        ...(params1.headers || {}),
        ...((params2 && params2.headers) || {}),
      },
    };
  }

  protected stringifyFormItem(formItem: unknown) {
    if (typeof formItem === "object" && formItem !== null) {
      return JSON.stringify(formItem);
    } else {
      return `${formItem}`;
    }
  }

  protected createFormData(input: Record<string, unknown>): FormData {
    if (input instanceof FormData) {
      return input;
    }
    return Object.keys(input || {}).reduce((formData, key) => {
      const property = input[key];
      const propertyContent: any[] =
        property instanceof Array ? property : [property];

      for (const formItem of propertyContent) {
        const isFileType = formItem instanceof Blob || formItem instanceof File;
        formData.append(
          key,
          isFileType ? formItem : this.stringifyFormItem(formItem),
        );
      }

      return formData;
    }, new FormData());
  }

  public request = async <T = any, _E = any>({
    secure,
    path,
    type,
    query,
    format,
    body,
    ...params
  }: FullRequestParams): Promise<AxiosResponse<T>> => {
    const secureParams =
      ((typeof secure === "boolean" ? secure : this.secure) &&
        this.securityWorker &&
        (await this.securityWorker(this.securityData))) ||
      {};
    const requestParams = this.mergeRequestParams(params, secureParams);
    const responseFormat = format || this.format || undefined;

    if (
      type === ContentType.FormData &&
      body &&
      body !== null &&
      typeof body === "object"
    ) {
      body = this.createFormData(body as Record<string, unknown>);
    }

    if (
      type === ContentType.Text &&
      body &&
      body !== null &&
      typeof body !== "string"
    ) {
      body = JSON.stringify(body);
    }

    return this.instance.request({
      ...requestParams,
      headers: {
        ...(requestParams.headers || {}),
        ...(type ? { "Content-Type": type } : {}),
      },
      params: query,
      responseType: responseFormat,
      data: body,
      url: path,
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
