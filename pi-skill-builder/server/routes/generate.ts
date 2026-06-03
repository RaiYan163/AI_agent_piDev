import type { AgentSessionEvent } from "@earendil-works/pi-coding-agent";
import { Router } from "express";
import { createFreshSession } from "../piSession.js";

const router = Router();

// POST /api/generate  { name, description, goal }
// Asks pi to draft a SKILL.md instructions body from a plain-English goal.
router.post("/", async (req, res) => {
	const { name, description, goal } = (req.body ?? {}) as {
		name?: string;
		description?: string;
		goal?: string;
	};

	if (!goal && !description) {
		return res.status(400).json({ error: "goal or description is required" });
	}

	let session;
	try {
		const fresh = await createFreshSession();
		session = fresh.session;

		if (fresh.modelFallbackMessage) {
			session.dispose();
			return res.status(503).json({
				error:
					"No AI model is configured. Run 'pi login' or set a provider API key (e.g. ANTHROPIC_API_KEY) to use AI-Assist.",
			});
		}

		let text = "";
		const unsubscribe = session.subscribe((event: AgentSessionEvent) => {
			if (event.type === "message_update" && event.assistantMessageEvent.type === "text_delta") {
				text += event.assistantMessageEvent.delta;
			}
		});

		const prompt = [
			"You are helping author a pi Agent Skill. Write ONLY the markdown body (no YAML frontmatter, no code fences around the whole thing) of a SKILL.md file.",
			"It must give an AI agent clear, numbered, step-by-step instructions, naming which built-in tools to use (read, bash, edit, write, grep, find, ls) and in what order.",
			"Do not call any tools yourself. Output the instructions text only.",
			"",
			`Skill name: ${name || "(unnamed)"}`,
			`Skill description: ${description || "(none)"}`,
			`What the skill should do: ${goal || description}`,
		].join("\n");

		await session.prompt(prompt);

		unsubscribe();
		session.dispose();
		session = undefined;

		res.json({ instructions: text.trim() });
	} catch (err) {
		session?.dispose();
		res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
	}
});

export default router;
