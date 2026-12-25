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

  it("renders no heading by default", () => {
    render(<Brand />);
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("wraps the link in an h1 when asked", () => {
    render(<Brand heading />);
    const h1 = screen.getByRole("heading", { level: 1, name: "Focus Timer" });
    expect(h1).toContainElement(screen.getByRole("link", { name: "Focus Timer" }));
  });

  it("gives CenteredLayout exactly one h1 linking home", () => {
    render(<CenteredLayout>body</CenteredLayout>);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Focus Timer" })).toHaveAttribute("href", "/");
  });

  it("centres its children in a narrow or wide column", () => {
    const { rerender } = render(<CenteredLayout>narrow</CenteredLayout>);
    expect(screen.getByText("narrow")).toHaveClass("max-w-sm");
    rerender(<CenteredLayout wide>wide</CenteredLayout>);
    expect(screen.getByText("wide")).toHaveClass("max-w-xl");
  });
});
