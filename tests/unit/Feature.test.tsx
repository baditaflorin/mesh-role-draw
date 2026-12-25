import { describe, expect, it } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createMockRoom, linkMockRooms } from "@baditaflorin/mesh-common/testing";
import { Feature } from "../../src/Feature";
import { config } from "../../src/config";
import { fitOf, readRoles } from "../../src/roles";

describe("Feature (component)", () => {
  it("renders the app name when connected", () => {
    const room = createMockRoom();
    render(<Feature room={room} config={config} />);
    expect(screen.getByRole("heading", { name: config.appName })).toBeInTheDocument();
    expect(screen.getByText("Choose a role")).toBeInTheDocument();
  });

  it("shows a connecting state when room is null", () => {
    render(<Feature room={null} config={config} />);
    for (const claimButton of screen.getAllByRole("button", { name: "Claim" })) {
      expect(claimButton).toBeDisabled();
    }
  });

  it("lets this peer claim and release a role", () => {
    const room = createMockRoom({ peerId: "alex" });
    render(<Feature room={room} config={config} />);
    const [firstClaim] = screen.getAllByRole("button", { name: "Claim" });
    if (!firstClaim) throw new Error("Expected a role claim button");
    fireEvent.click(firstClaim);
    expect(screen.getByText("You hold 1 role")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Release" }));
    expect(screen.getByText("Choose a role")).toBeInTheDocument();
  });

  it("lets the room write its own list; a role that stays keeps its owner", () => {
    const roomA = createMockRoom({ peerId: "ana" });
    const roomB = createMockRoom({ peerId: "leo" });
    linkMockRooms(roomA, roomB);
    const a = within(render(<Feature room={roomA} config={config} />).container);
    const b = within(render(<Feature room={roomB} config={config} />).container);
    const claim = (p: typeof a, n: number) =>
      act(() => p.getAllByRole("button", { name: "Claim" })[n]!.click());
    claim(a, 0); // Host
    claim(b, 1); // Timekeeper
    act(() => a.getByRole("button", { name: "Change the list" }).click());
    const list = a.getByLabelText("One role on each line");
    expect(list).toHaveValue("Host\nTimekeeper\nScribe");
    act(() => void fireEvent.change(list, { target: { value: "Host\nCook\n\ncook" } }));
    act(() => a.getByRole("button", { name: "Save 2 roles" }).click());

    expect(b.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Host",
      "Cook",
    ]);
    expect(a.getByText("You hold 1 role")).toBeInTheDocument();
    expect(b.getByText("Choose a role")).toBeInTheDocument();
  });

  it("tells a third person that three people and two roles do not fit", () => {
    const room = createMockRoom({ peerId: "tom" });
    room.doc.getMap("roles:list").set("current", ["Host", "Cook"]);
    for (const [role, peerId] of [
      ["Host", "ana"],
      ["Cook", "leo"],
    ] as const)
      room.doc.getMap("roles").set(role, { role, peerId, claimedAt: 1 });
    const page = within(render(<Feature room={room} config={config} />).container);
    expect(page.getByText("No role is free")).toBeInTheDocument();
    expect(page.getByText(/you have none this time/)).toBeInTheDocument();
  });
});

describe("the list of roles", () => {
  it("leaves out empty lines and repeated roles", () => {
    expect(readRoles("  Host \n\nTime   keeper\nhost\n")).toEqual(["Host", "Time keeper"]);
    expect(readRoles("\n ")).toEqual([]);
  });

  it("says how people and roles fit", () => {
    expect(fitOf(3, 1, 2, true)).toBeNull();
    expect(fitOf(3, 3, 0, true)).toBeNull();
    expect(fitOf(4, 3, 0, false)).toMatch(/^All roles are taken/);
    expect(fitOf(2, 2, 1, true)).toMatch(/1 is still free. Take a second one, or leave it free/);
    expect(fitOf(2, 2, 3, true)).toMatch(/3 are still free/);
  });
});
