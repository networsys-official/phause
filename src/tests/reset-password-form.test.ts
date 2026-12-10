import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { routerMock } = vi.hoisted(() => ({ routerMock: { replace: vi.fn() } }));

vi.mock("next/navigation", () => ({ useRouter: () => routerMock }));
vi.mock("@/services/auth.service", () => ({ resetPassword: vi.fn() }));

import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

describe("reset password form", () => {
  afterEach(() => {
    vi.useRealTimers();
    routerMock.replace.mockReset();
  });

  it("renders a valid reset form for the supplied token", () => {
    render(createElement(ResetPasswordForm, { token: "secure-token" }));

    expect(screen.getByLabelText(/New Password/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Update password" })).toBeTruthy();
  });
});
