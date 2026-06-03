import type { AgentSessionEvent } from "@earendil-works/pi-coding-agent";
import { Router } from "express";
import { createFreshSession } from "../piSession.js";
import { readSkill, sanitizeName } from "../skillManager.js";

const router = Router();

// POST /api/run  { skillName, userInput }  -> text/event-stream
router.post("/", async (req, res) => {
	const { skillName, userInput } = (req.body ?? {}) as { skillName?: string; userInput?: string };

	res.setHeader("Content-Type", "text/event-stream");
	res.setHeader("Cache-Control", "no-cache");
	res.setHeader("Connection", "keep-alive");
	res.flushHeaders();

	const send = (type: string, data: Record<string, unknown> = {}) => {
		res.write(`data: ${JSON.stringify({ type, ...data })}\n\n`);
	};

	if (!skillName) {
		send("error", { message: "skillName is required" });
		return res.end();
	}

	const safeName = sanitizeName(skillName);
	const skill = await readSkill(safeName);
	if (!skill) {
		send("error", { message: `Skill "${skillName}" not found` });
		return res.end();
	}

	let session;
	try {
		const fresh = await createFreshSession();
		session = fresh.session;

		// No model/auth configured: surface a friendly message instead of crashing.
		if (fresh.modelFallbackMessage) {
			send("error", {
				message:
					"No AI model is configured. Run 'pi login' or set a provider API key (e.g. ANTHROPIC_API_KEY) so skills can execute.",
				detail: fresh.modelFallbackMessage,
			});
			session.dispose();
			return res.end();
		}

		const unsubscribe = session.subscribe((event: AgentSessionEvent) => {
			switch (event.type) {
				case "agent_start":
					send("agent_start");
					break;
				case "message_update":
					if (event.assistantMessageEvent.type === "text_delta") {
						send("text_delta", { delta: event.assistantMessageEvent.delta });
					}
					break;
				case "tool_execution_start":
					send("tool_start", { toolName: event.toolName, args: event.args });
					break;
				case "tool_execution_end":
					send("tool_end", { toolName: event.toolName, isError: event.isError });
					break;
				case "agent_end":
					send("agent_end");
					break;
			}
		});

		// pi expands "/skill:<name>" automatically. Args are everything after the
		// FIRST space, so user input must follow a single space (newlines would
		// otherwise be captured into the skill name and break the lookup).
		const trimmedInput = (userInput ?? "").trim();
		const prompt = trimmedInput ? `/skill:${safeName} ${trimmedInput}` : `/skill:${safeName}`;

		await session.prompt(prompt);

		unsubscribe();
		send("done");
		session.dispose();
		session = undefined;
	} catch (err) {
		send("error", { message: err instanceof Error ? err.message : String(err) });
		session?.dispose();
	}

	res.end();
});

export default router;
