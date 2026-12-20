// src/cricapi.js
const API_KEY = import.meta.env.VITE_CRICAPI_KEY || "";
const BASE = "https://api.cricapi.com/v1";

export async function fetchCurrentMatches() {
  if (!API_KEY) {
    console.warn("VITE_CRICAPI_KEY missing — using empty list");
    return [];
  }
  const res = await fetch(
    `${BASE}/currentMatches?apikey=${API_KEY}&offset=0`
  );
  const json = await res.json();
  if (json.status !== "success") {
    throw new Error(json.reason || "CricAPI error");
  }
  return json.data || [];
}