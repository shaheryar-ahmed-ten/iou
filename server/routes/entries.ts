// The signed-in user's ledger entries, plus CSV export.
import crypto from "node:crypto";
import { Router } from "express";
import { currencyOf, roundAmount } from "../../shared/currency";
import { KINDS, personKey, validateEntry } from "../../shared/ledger";
import type { Entry } from "../../shared/types";
import { deleteEntry, getEntry, hasDatabase, listEntries, saveEntry } from "../lib/store";
import { me, requireUser } from "../middleware";

const router = Router();
router.use(["/entries", "/export"], requireUser);

/** Sent when an account (made with Google from the login page) hasn't picked its currency yet. */
export const NO_CURRENCY = { error: "Choose the currency for your ledger first.", code: "no_currency" };

router.get("/entries", async (req, res) => {
  res.json({ entries: await listEntries(me(req).id), hasDatabase });
});

router.post("/entries", async (req, res) => {
  const code = me(req).currency;
  if (!code) return void res.status(409).json(NO_CURRENCY);
  // Every entry is recorded in the ledger's currency, rounded to its smallest unit.
  const { value, error } = validateEntry(req.body, currencyOf(code));
  if (error || !value) return void res.status(400).json({ error });
  const uid = me(req).id;
  // Reuse the spelling already on file for this person ("bilal" -> "Bilal").
  const match = (await listEntries(uid)).find(e => personKey(e.person) === personKey(value.person));
  const entry: Entry = { id: crypto.randomUUID(), ...value, currency: code, person: match ? match.person : value.person, createdAt: new Date().toISOString() };
  await saveEntry(uid, entry);
  res.status(201).json({ entry });
});

router.patch("/entries/:id", async (req, res) => {
  const uid = me(req).id;
  const existing = await getEntry(uid, req.params.id);
  if (!existing) return void res.status(404).json({ error: "That entry no longer exists." });
  // An edit stays in the currency the entry was recorded in.
  const { value, error } = validateEntry({ ...existing, ...req.body }, currencyOf(existing.currency || me(req).currency));
  if (error || !value) return void res.status(400).json({ error });
  const entry: Entry = { ...existing, ...value, updatedAt: new Date().toISOString() };
  await saveEntry(uid, entry);
  res.json({ entry });
});

router.delete("/entries/:id", async (req, res) => {
  await deleteEntry(me(req).id, req.params.id);
  res.json({ ok: true });
});

const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (typeof v === "string" && /^[=+\-@]/.test(s)) s = "'" + s; // keep spreadsheet apps from running it as a formula
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

router.get("/export", async (req, res) => {
  const entries = (await listEntries(me(req).id)).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  const cur = currencyOf(me(req).currency);
  const rows: unknown[][] = [["Date", "Person", "What happened", `Amount (${cur.code})`, `Effect on balance (${cur.code})`, "Note"]];
  for (const e of entries) {
    rows.push([e.date, e.person, KINDS[e.kind]?.label || e.kind, e.amount, roundAmount((KINDS[e.kind]?.sign || 0) * e.amount, cur), e.note]);
  }
  res.set({
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="iou-${new Date().toISOString().slice(0, 10)}.csv"`,
  });
  res.send("﻿" + rows.map(r => r.map(cell).join(",")).join("\r\n"));
});

export default router;
