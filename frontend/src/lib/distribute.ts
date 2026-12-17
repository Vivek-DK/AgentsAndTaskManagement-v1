// The home page demo follows the same rules as the backend.

export type Owners = Record<string, string>; // contact -> agent

// A new upload: equal blocks first, then the leftovers one by one.
// Same as backend/services/distributionService.ts
export const distribute = (contacts: string[], agents: string[]): Owners => {
  const owners: Owners = {};
  const base = Math.floor(contacts.length / agents.length);

  contacts.forEach((contact, i) => {
    const block = Math.floor(i / base);
    owners[contact] = agents[block < agents.length ? block : i % agents.length];
  });

  return owners;
};

// The team changed: a leaving agent's contacts go to whoever has the fewest,
// then contacts move from the busiest to the least busy until it is level.
// Same as backend/services/rebalance.service.ts
export const rebalance = (owners: Owners, agents: string[]): Owners => {
  const next = { ...owners };
  const held = (agent: string) =>
    Object.keys(next).filter((contact) => next[contact] === agent);
  const fewest = () =>
    agents.reduce((best, a) => (held(a).length < held(best).length ? a : best));
  const most = () =>
    agents.reduce((best, a) => (held(a).length > held(best).length ? a : best));

  for (const contact of Object.keys(next)) {
    if (!agents.includes(next[contact])) next[contact] = fewest();
  }

  while (held(most()).length - held(fewest()).length > 1) {
    next[held(most()).pop()!] = fewest();
  }

  return next;
};
