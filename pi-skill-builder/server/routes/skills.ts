import { Router } from "express";
import { deleteSkill, listSkills, readSkill, saveSkill } from "../skillManager.js";

const router = Router();

// GET /api/skills - list all saved skills (frontmatter only)
router.get("/", async (_req, res) => {
	try {
		const skills = await listSkills();
		res.json({ skills });
	} catch (err) {
		res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
	}
});

// GET /api/skills/:name - full skill including instructions body
router.get("/:name", async (req, res) => {
	try {
		const skill = await readSkill(req.params.name);
		if (!skill) {
			return res.status(404).json({ error: "Skill not found" });
		}
		res.json({ skill });
	} catch (err) {
		res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
	}
});

// POST /api/skills - create or update a skill
router.post("/", async (req, res) => {
	try {
		const { name, description, instructions } = req.body ?? {};
		if (!name || !description || !instructions) {
			return res.status(400).json({ error: "name, description, and instructions are required" });
		}
		const savedName = await saveSkill(name, description, instructions);
		res.json({ ok: true, name: savedName });
	} catch (err) {
		res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
	}
});

// DELETE /api/skills/:name - delete a skill directory
router.delete("/:name", async (req, res) => {
	try {
		await deleteSkill(req.params.name);
		res.json({ ok: true });
	} catch (err) {
		res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
	}
});

export default router;
