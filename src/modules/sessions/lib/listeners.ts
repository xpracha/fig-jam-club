// Listener places of one session (LIST-1 … LIST-3), derived from the
// registrations in their order: the first `capacity` attend, the rest wait.

/** The viewer's listener place: attending, waiting at a position, or none. */
export type ListenerSpot =
  | { status: "attending" }
  | { status: "waitlisted"; position: number }
  | { status: "none" };

/** What the session page shows about listening. */
export interface ListenerPlaces {
  capacity: number;
  attending: number;
  waitlisted: number;
  viewer: ListenerSpot;
  /** The viewer plays or waits in a slot, so they can't register (rule 6). */
  viewerPerforms: boolean;
}

export type ListenerChange = "join" | "leave";

export type ListenerResult =
  | { ok: true }
  | {
      ok: false;
      reason:
        | "closed"
        | "notFound"
        | "noListeners"
        | "alreadyIn"
        | "performer"
        | "notRegistered";
    };

// toListenerPlaces — the counts and the viewer's spot from the registered
// user ids, in their order
export const toListenerPlaces = (
  userIds: string[],
  capacity: number,
  viewerId: string,
  viewerPerforms: boolean
): ListenerPlaces => {
  const index = userIds.indexOf(viewerId);
  let viewer: ListenerSpot = { status: "none" };
  if (index !== -1) {
    viewer =
      index < capacity
        ? { status: "attending" }
        : { status: "waitlisted", position: index - capacity + 1 };
  }
  return {
    capacity,
    attending: Math.min(userIds.length, capacity),
    waitlisted: Math.max(userIds.length - capacity, 0),
    viewer,
    viewerPerforms,
  };
};

// isListenerFull — every listener place is taken, so a new one waits
export const isListenerFull = ({ attending, capacity }: ListenerPlaces) =>
  attending >= capacity;
