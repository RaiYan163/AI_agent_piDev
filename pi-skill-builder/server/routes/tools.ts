import { Router } from "express";
import { createFreshSession } from "../piSession.js";

const router = Router();

// GET /api/tools
// Returns all tools registered in pi: name, description, parameters (JSON schema).
router.get("/", async (_req, res) => {
	let session;
	try {
		const fresh = await createFreshSession();
		session = fresh.session;
		const tools = session.agent.state.tools.map((t) => ({
			name: t.name,
			description: t.description,
			parameters: t.parameters ?? {},
		}));
		res.json({ tools });
	} catch (err) {
		res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
	} finally {
		session?.dispose();
	}
});

export default router;
