import path from "node:path";
import cors from "cors";
import express from "express";
import generateRouter from "./routes/generate.js";
import runRouter from "./routes/run.js";
import skillsRouter from "./routes/skills.js";
import toolsRouter from "./routes/tools.js";

const app = express();
const PORT = Number(process.env.PORT ?? 3000);

// Resolve client relative to the project root (npm scripts run from there).
const clientDir = path.resolve(process.cwd(), "client");

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.use("/api/tools", toolsRouter);
app.use("/api/skills", skillsRouter);
app.use("/api/run", runRouter);
app.use("/api/generate", generateRouter);

app.use(express.static(clientDir));
app.get("*", (_req, res) => {
	res.sendFile(path.join(clientDir, "index.html"));
});

app.listen(PORT, () => {
	console.log(`Pi Skill Builder running at http://localhost:${PORT}`);
});
