import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import RegistrationModal from "@/components/registration/RegistrationModal";

describe("registration organization name", () => {
  it("keeps letters, numbers and spaces while removing special characters", () => {
    render(React.createElement(RegistrationModal, { open: true, onClose: vi.fn() }));

    const organizationInput = screen.getByLabelText(/Organisation/) as HTMLInputElement;
    fireEvent.change(organizationInput, { target: { value: "Acme @! 123 Labs" } });

    expect(organizationInput.value).toBe("Acme 123 Labs");
  });

  it("preserves letters from non-English names", () => {
    render(React.createElement(RegistrationModal, { open: true, onClose: vi.fn() }));

    const organizationInput = screen.getByLabelText(/Organisation/) as HTMLInputElement;
    fireEvent.change(organizationInput, { target: { value: "Société 東京" } });

    expect(organizationInput.value).toBe("Société 東京");
  });
});
