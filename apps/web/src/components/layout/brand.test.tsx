import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Brand } from "./brand";
import { CenteredLayout } from "./centered-layout";

describe("layout", () => {
  it("shows the app name as a link home", () => {
    render(<Brand className="extra" />);
    const link = screen.getByRole("link", { name: "Focus Timer" });
    expect(link).toHaveAttribute("href", "/");
    expect(link).toHaveClass("extra");
  });

  it("centres its children in a narrow or wide column", () => {
    const { rerender } = render(<CenteredLayout>narrow</CenteredLayout>);
    expect(screen.getByText("narrow")).toHaveClass("max-w-sm");
    rerender(<CenteredLayout wide>wide</CenteredLayout>);
    expect(screen.getByText("wide")).toHaveClass("max-w-xl");
  });
});
