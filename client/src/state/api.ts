import {
  BaseQueryFn,
  createApi,
  FetchArgs,
  fetchBaseQuery,
  FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";

export type Role = "PO" | "BA" | "DEV";

export const ROLE_LABEL: Record<Role, string> = { PO: "PO", BA: "BA", DEV: "Dev" };

export interface User {
  id: number;
  username: string;
  displayName: string;
  role: Role;
  profilePictureUrl: string | null;
  isActive: boolean;
}

export type UserRef = Pick<User, "id" | "username" | "displayName" | "profilePictureUrl">;

export interface Project {
  id: number;
  key: string;
  name: string;
  description: string | null;
}

const rawBaseQuery = fetchBaseQuery({ baseUrl: "/api", credentials: "include" });

const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extra,
) => {
  const result = await rawBaseQuery(args, api, extra);
  const url = typeof args === "string" ? args : args.url;
  if (
    result.error?.status === 401 &&
    !url.startsWith("auth/login") &&
    !url.startsWith("auth/me") &&
    typeof window !== "undefined"
  ) {
    window.location.href = "/login";
  }
  return result;
};

export const api = createApi({
  baseQuery,
  reducerPath: "api",
  tagTypes: [
    "Me",
    "Users",
    "Project",
    "Tickets",
    "Ticket",
    "Epics",
    "Backlog",
    "Sprints",
    "Comments",
    "Notifications",
    "Wbs",
  ],
  endpoints: (build) => ({
    me: build.query<{ user: User }, void>({
      query: () => "auth/me",
      providesTags: ["Me"],
    }),
    login: build.mutation<{ user: User }, { username: string; password: string }>({
      query: (body) => ({ url: "auth/login", method: "POST", body }),
      invalidatesTags: ["Me"],
    }),
    logout: build.mutation<void, void>({
      query: () => ({ url: "auth/logout", method: "POST" }),
    }),
    changePassword: build.mutation<void, { currentPassword: string; newPassword: string }>({
      query: (body) => ({ url: "auth/change-password", method: "POST", body }),
    }),
    getUsers: build.query<User[], void>({
      query: () => "users",
      providesTags: ["Users"],
    }),
    createUser: build.mutation<
      User,
      { username: string; displayName: string; role: Role; password: string }
    >({
      query: (body) => ({ url: "users", method: "POST", body }),
      invalidatesTags: ["Users"],
    }),
    updateUser: build.mutation<
      User,
      { id: number; displayName?: string; role?: Role; isActive?: boolean }
    >({
      query: ({ id, ...body }) => ({ url: `users/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Users", "Me"],
    }),
    resetPassword: build.mutation<void, { id: number; password: string }>({
      query: ({ id, password }) => ({
        url: `users/${id}/reset-password`,
        method: "POST",
        body: { password },
      }),
    }),
    getProject: build.query<Project, void>({
      query: () => "project",
      providesTags: ["Project"],
    }),
    updateProject: build.mutation<Project, Partial<Omit<Project, "id">>>({
      query: (body) => ({ url: "project", method: "PATCH", body }),
      invalidatesTags: ["Project"],
    }),
  }),
});

export const {
  useMeQuery,
  useLoginMutation,
  useLogoutMutation,
  useChangePasswordMutation,
  useGetUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useResetPasswordMutation,
  useGetProjectQuery,
  useUpdateProjectMutation,
} = api;
