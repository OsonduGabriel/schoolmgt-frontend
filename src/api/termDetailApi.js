import api from "./api";

// What the school prints on EVERY report card of a term: the place the cards are issued in
// ("Done in ..."), the date issued and the date the school resumes. Entered once per term and session.
// -> { term, session, issuedAt, issuedOn, resumesOn }   (nulls when nothing is saved; dates are YYYY-MM-DD)
export const getTermDetail = async ({ term, session }) =>
  (await api.get("/term-details", { params: { term, session } })).data.data;

// Admin. A field that is left out is unchanged; null or "" clears it.
export const saveTermDetail = async (body) => (await api.put("/term-details", body)).data.data;

export const MAX_PLACE = 100;
