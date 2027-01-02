// The user's synced Google contacts: read them (for name matching and WhatsApp links) or remove them.
// Syncing starts with GET /api/oauth/google/start?mode=contacts from Settings.
import { Router } from "express";
import { deleteContacts, getContacts } from "../lib/store";
import { me, requireUser } from "../middleware";

const router = Router();
router.use("/contacts", requireUser);

router.get("/contacts", async (req, res) => {
  const list = await getContacts(me(req).id);
  res.json({ contacts: list?.contacts || [], syncedAt: list?.syncedAt || null });
});

router.delete("/contacts", async (req, res) => {
  await deleteContacts(me(req).id);
  res.json({ ok: true });
});

export default router;
