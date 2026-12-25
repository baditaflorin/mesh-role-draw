import { useEffect, useState } from "react";
import { useRoster, useSharedRoles } from "@baditaflorin/mesh-common";
import type { MeshConfig, YRoom } from "@baditaflorin/mesh-common";
import { FIRST_ROLES, fitOf, readRoles } from "./roles";

const LIST_KEY = "roles:list";

export function Feature({ room, config }: { room: YRoom | null; config: MeshConfig }) {
  const [, rerender] = useState(0);
  const [draft, setDraft] = useState<string | null>(null);
  useEffect(() => {
    if (!room) return;
    const list = room.doc.getMap<string[]>(LIST_KEY);
    const update = () => rerender((n) => n + 1);
    list.observe(update);
    return () => list.unobserve(update);
  }, [room]);

  const roles = room?.doc.getMap<string[]>(LIST_KEY).get("current") ?? FIRST_ROLES;
  const shared = useSharedRoles(room);
  const people = Math.max(1, useRoster(room).present.length);
  const claims = shared.claims.filter((claim) => roles.includes(claim.role));
  const myClaims = claims.filter((claim) => claim.peerId === room?.peerId);
  const holders = new Set(claims.map((claim) => claim.peerId)).size;
  const fit = fitOf(people, holders, roles.length - claims.length, myClaims.length > 0);

  const written = draft === null ? [] : readRoles(draft);
  const save = () => {
    if (!room || written.length === 0) return;
    room.doc.transact(() => {
      room.doc.getMap<string[]>(LIST_KEY).set("current", written);
      // Whoever holds a role that is still on the list keeps it.
      const held = room.doc.getMap("roles");
      [...held.keys()].filter((role) => !written.includes(role)).forEach((r) => held.delete(r));
    });
    setDraft(null);
  };

  return (
    <main className="role-board">
      <h1>{config.appName}</h1>
      <p className="lede">Claim a lightweight role before the conversation starts.</p>
      <p className="role-count" aria-live="polite">
        {myClaims.length
          ? `You hold ${myClaims.length} role${myClaims.length === 1 ? "" : "s"}`
          : roles.length > claims.length
            ? "Choose a role"
            : "No role is free"}
      </p>
      {room && fit && <p className="role-fit">{fit}</p>}
      <div className="role-list">
        {roles.map((role) => {
          const claim = claims.find((entry) => entry.role === role);
          const mine = Boolean(room && claim?.peerId === room.peerId);
          return (
            <section className={mine ? "role-card mine" : "role-card"} key={role}>
              <div>
                <h2>{role}</h2>
                <p>{claim ? (mine ? "Yours" : "Claimed by another peer") : "Available"}</p>
              </div>
              {mine ? (
                <button type="button" onClick={() => shared.release(role)}>
                  Release
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!room || Boolean(claim)}
                  onClick={() => shared.claim(role)}
                >
                  Claim
                </button>
              )}
            </section>
          );
        })}
      </div>
      {draft === null ? (
        <button
          className="role-edit"
          type="button"
          disabled={!room}
          onClick={() => setDraft(roles.join("\n"))}
        >
          Change the list
        </button>
      ) : (
        <section className="role-form">
          <label>
            One role on each line
            <textarea
              rows={Math.max(4, draft.split("\n").length)}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </label>
          <p>Everybody in the room gets this list. A role that stays on it stays with its owner.</p>
          <button
            className="role-edit"
            type="button"
            disabled={written.length === 0}
            onClick={save}
          >
            Save {written.length} {written.length === 1 ? "role" : "roles"}
          </button>{" "}
          <button className="role-edit" type="button" onClick={() => setDraft(null)}>
            Cancel
          </button>
        </section>
      )}
    </main>
  );
}
