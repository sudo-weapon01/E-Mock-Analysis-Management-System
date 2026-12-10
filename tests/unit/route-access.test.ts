import { describe, it, expect } from "vitest";
import { resolveRouteAccess } from "@/lib/auth/route-access";

const base = {
  pathname: "/dashboard",
  role: "CLASS_TEACHER" as const,
  isActive: true,
  schoolSuspended: false,
  mustChangePassword: false,
};

describe("resolveRouteAccess", () => {
  it("allows public paths without a session", () => {
    for (const path of [
      "/",
      "/login",
      "/privacy",
      "/terms",
      "/verify",
      "/verify/ABC123",
      "/suspended",
      "/offline",
    ]) {
      expect(resolveRouteAccess({ ...base, pathname: path, role: null }), path).toEqual({
        action: "allow",
      });
    }
  });

  it("allows static assets and api routes", () => {
    for (const path of [
      "/_next/static/chunk.js",
      "/favicon.ico",
      "/api/health",
      "/manifest.json",
    ]) {
      expect(resolveRouteAccess({ ...base, pathname: path, role: null }), path).toEqual({
        action: "allow",
      });
    }
  });

  it("lets unknown addresses through so Next renders a 404", () => {
    for (const path of ["/no-such-page", "/foo/bar", "/dashbord"]) {
      expect(resolveRouteAccess({ ...base, pathname: path, role: null }), path).toEqual({
        action: "allow",
      });
    }
  });

  it("still protects every real app route", () => {
    for (const path of ["/students", "/report-cards", "/super-admin/schools", "/settings"]) {
      expect(resolveRouteAccess({ ...base, pathname: path, role: null }), path).toEqual({
        action: "redirect",
        to: "/login",
      });
    }
  });

  it("redirects anonymous users on protected routes", () => {
    expect(resolveRouteAccess({ ...base, pathname: "/dashboard", role: null })).toEqual({
      action: "redirect",
      to: "/login",
    });
  });

  it("redirects logged-in users away from /login to their home", () => {
    expect(resolveRouteAccess({ ...base, pathname: "/login" })).toEqual({
      action: "redirect",
      to: "/dashboard",
    });
    expect(resolveRouteAccess({ ...base, pathname: "/login", role: "SUPER_ADMIN" })).toEqual({
      action: "redirect",
      to: "/super-admin",
    });
  });

  it("sends suspended-school users to /suspended", () => {
    expect(resolveRouteAccess({ ...base, pathname: "/dashboard", schoolSuspended: true })).toEqual({
      action: "redirect",
      to: "/suspended",
    });
  });

  it("sends deactivated users to /suspended", () => {
    expect(resolveRouteAccess({ ...base, pathname: "/dashboard", isActive: false })).toEqual({
      action: "redirect",
      to: "/suspended",
    });
  });

  it("forces password change before anything else", () => {
    expect(resolveRouteAccess({ ...base, pathname: "/results", mustChangePassword: true })).toEqual(
      { action: "redirect", to: "/change-password" },
    );
    expect(
      resolveRouteAccess({ ...base, pathname: "/change-password", mustChangePassword: true }),
    ).toEqual({ action: "allow" });
  });

  it("keeps school users out of the super admin area", () => {
    expect(resolveRouteAccess({ ...base, pathname: "/super-admin/schools" })).toEqual({
      action: "redirect",
      to: "/dashboard",
    });
    expect(resolveRouteAccess({ ...base, pathname: "/super-admin", role: "ADMIN" })).toEqual({
      action: "redirect",
      to: "/dashboard",
    });
  });

  it("forces super admins into the super admin area", () => {
    expect(resolveRouteAccess({ ...base, pathname: "/dashboard", role: "SUPER_ADMIN" })).toEqual({
      action: "redirect",
      to: "/super-admin",
    });
    expect(
      resolveRouteAccess({ ...base, pathname: "/super-admin/schools", role: "SUPER_ADMIN" }),
    ).toEqual({ action: "allow" });
  });

  it("suspended check wins over role routing", () => {
    expect(
      resolveRouteAccess({
        ...base,
        pathname: "/super-admin",
        role: "SUPER_ADMIN",
        schoolSuspended: true,
      }),
    ).toEqual({ action: "redirect", to: "/suspended" });
  });
});
