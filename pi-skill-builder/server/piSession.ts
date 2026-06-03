import {
	type AgentSession,
	AuthStorage,
	createAgentSession,
	DefaultResourceLoader,
	getAgentDir,
	ModelRegistry,
	SessionManager,
} from "@earendil-works/pi-coding-agent";

// Built-in coding tools we expose to skills.
const TOOLS = ["read", "bash", "edit", "write", "grep", "find", "ls"];

export interface FreshSession {
	session: AgentSession;
	/** Set when no usable model/auth was found; runs cannot proceed. */
	modelFallbackMessage?: string;
}

/**
 * Create a brand new, isolated in-memory session.
 *
 * A fresh session per request keeps runs from bleeding into each other and
 * ensures newly-saved skills are discovered (the loader reloads here).
 */
export async function createFreshSession(): Promise<FreshSession> {
	const authStorage = AuthStorage.create();
	const modelRegistry = ModelRegistry.create(authStorage);

	const loader = new DefaultResourceLoader({ cwd: process.cwd(), agentDir: getAgentDir() });
	await loader.reload();

	const { session, modelFallbackMessage } = await createAgentSession({
		cwd: process.cwd(),
		authStorage,
		modelRegistry,
		sessionManager: SessionManager.inMemory(),
		resourceLoader: loader,
		tools: TOOLS,
	});

	return { session, modelFallbackMessage };
}
