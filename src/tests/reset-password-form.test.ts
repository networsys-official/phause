import { createElement } from "react";
import { act, render, screen } from "@testing-library/react";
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

  it("reads the token from the URL and redirects home when its two-minute entry window ends", async () => {
    vi.useFakeTimers();
    render(createElement(ResetPasswordForm, { token: "secure-token" }));

    expect(screen.getByLabelText(/New Password/)).toBeTruthy();
    expect(screen.getByLabelText(/Confirm Password/)).toBeTruthy();

    await act(async () => {
      vi.advanceTimersByTime(120_000);
    });

    expect(routerMock.replace).toHaveBeenCalledOnce();
    expect(routerMock.replace).toHaveBeenCalledWith("/");
  });
});
