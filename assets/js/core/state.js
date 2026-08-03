const state = {
  status: "idle",
  error: null,
  data: null,
  dataMode: null,
  filters: {
    query: "",
    faith: "",
    sort: "gold",
    ranking: "coins",
  },
};

const listeners = new Set();

export function getState() {
  return state;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setState(patch) {
  Object.assign(state, patch);
  for (const listener of listeners) listener(state);
}

export function setFilters(patch) {
  Object.assign(state.filters, patch);
  for (const listener of listeners) listener(state);
}
