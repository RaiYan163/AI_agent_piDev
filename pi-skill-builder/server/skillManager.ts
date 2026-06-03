import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { stripFrontmatter } from "@earendil-works/pi-coding-agent";

// Pi's global skill directory (~/.pi/agent/skills)
const SKILLS_DIR = path.join(os.homedir(), ".pi", "agent", "skills");

export interface SkillMeta {
	name: string;
	description: string;
	filePath: string;
}

export interface SkillFull extends SkillMeta {
	instructions: string;
}

async function ensureDir(): Promise<void> {
	await fs.mkdir(SKILLS_DIR, { recursive: true });
}

// Parse the minimal frontmatter fields we need (name + description).
// We only read these two; pi's loader handles the rest at runtime.
function parseMeta(content: string): { name: string; description: string } {
	const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
	if (!match) return { name: "", description: "" };
	const block = match[1];
	const readField = (field: string): string => {
		const line = block.match(new RegExp(`^${field}:\\s*(.+)$`, "m"))?.[1] ?? "";
		// Strip surrounding quotes if present.
		return line.trim().replace(/^["'](.*)["']$/, "$1");
	};
	return { name: readField("name"), description: readField("description") };
}

// Pi skill name rules: lowercase a-z, 0-9, single hyphens, no leading/trailing hyphen.
export function sanitizeName(name: string): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9-]/g, "-")
		.replace(/-+/g, "-")
		.replace(/^-+|-+$/g, "");
}

// YAML-safe single-line scalar: collapse newlines, wrap in double quotes, escape quotes/backslashes.
function yamlQuote(value: string): string {
	const collapsed = value.replace(/\s*\r?\n\s*/g, " ").trim();
	const escaped = collapsed.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
	return `"${escaped}"`;
}

export async function listSkills(): Promise<SkillMeta[]> {
	await ensureDir();
	const entries = await fs.readdir(SKILLS_DIR, { withFileTypes: true });
	const skills: SkillMeta[] = [];

	for (const entry of entries) {
		if (!entry.isDirectory()) continue;
		const skillFile = path.join(SKILLS_DIR, entry.name, "SKILL.md");
		try {
			const content = await fs.readFile(skillFile, "utf8");
			const { name, description } = parseMeta(content);
			if (description) {
				skills.push({ name: name || entry.name, description, filePath: skillFile });
			}
		} catch {
			// Skip malformed or non-skill directories.
		}
	}

	skills.sort((a, b) => a.name.localeCompare(b.name));
	return skills;
}

export async function readSkill(name: string): Promise<SkillFull | null> {
	const skillFile = path.join(SKILLS_DIR, name, "SKILL.md");
	try {
		const content = await fs.readFile(skillFile, "utf8");
		const { name: parsedName, description } = parseMeta(content);
		const instructions = stripFrontmatter(content).trim();
		return { name: parsedName || name, description, instructions, filePath: skillFile };
	} catch {
		return null;
	}
}

export async function saveSkill(name: string, description: string, instructions: string): Promise<string> {
	await ensureDir();
	const safeName = sanitizeName(name);
	if (!safeName) {
		throw new Error("Skill name must contain at least one lowercase letter or digit");
	}

	const skillDir = path.join(SKILLS_DIR, safeName);
	await fs.mkdir(skillDir, { recursive: true });

	const content = `---
name: ${safeName}
description: ${yamlQuote(description)}
---

${instructions.trim()}
`;
	await fs.writeFile(path.join(skillDir, "SKILL.md"), content, "utf8");
	return safeName;
}

export async function deleteSkill(name: string): Promise<void> {
	const safeName = sanitizeName(name);
	if (!safeName) {
		throw new Error("Invalid skill name");
	}
	const skillDir = path.join(SKILLS_DIR, safeName);
	await fs.rm(skillDir, { recursive: true, force: true });
}
