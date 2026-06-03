const { useState, useEffect, useCallback, useRef } = React;

const TABS = [
  { id: "tools", label: "Tools" },
  { id: "builder", label: "Skill Builder" },
  { id: "runner", label: "Runner" },
];

async function api(path, options) {
  const res = await fetch(path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function Header({ activeTab, setActiveTab }) {
  return (
    <header className="border-b border-zinc-800 sticky top-0 bg-zinc-950/90 backdrop-blur z-10">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-fuchsia-500 flex items-center justify-center font-bold">
            pi
          </div>
          <div>
            <h1 className="text-lg font-semibold leading-tight">Pi Skill Builder</h1>
            <p className="text-xs text-zinc-500">Browse tools, author skills, run them live</p>
          </div>
        </div>
        <nav className="flex gap-1 bg-zinc-900 rounded-lg p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={
                "px-4 py-1.5 rounded-md text-sm font-medium transition " +
                (activeTab === t.id ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-zinc-200")
              }
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

function ToolCard({ tool, onUse }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-zinc-800 rounded-xl p-4 bg-zinc-900/50 hover:border-zinc-700 transition">
      <div className="flex items-start justify-between gap-3">
        <div>
          <code className="text-indigo-400 font-semibold">{tool.name}</code>
          <p className="text-sm text-zinc-400 mt-1">{tool.description}</p>
        </div>
        <button
          onClick={() => onUse(tool)}
          className="shrink-0 text-xs px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
        >
          Use
        </button>
      </div>
      <button onClick={() => setOpen((o) => !o)} className="mt-3 text-xs text-zinc-500 hover:text-zinc-300">
        {open ? "Hide" : "Show"} parameters
      </button>
      {open && (
        <pre className="mt-2 text-xs bg-zinc-950 border border-zinc-800 rounded-lg p-3 overflow-auto max-h-64 text-zinc-400">
          {JSON.stringify(tool.parameters, null, 2)}
        </pre>
      )}
    </div>
  );
}

function ToolsBrowser({ tools, loading, error, onUse }) {
  return (
    <div>
      <h2 className="text-xl font-semibold mb-1">Available Tools</h2>
      <p className="text-sm text-zinc-500 mb-4">
        Built-in tools registered in pi. Reference these by name in your skill instructions.
      </p>
      {loading && <p className="text-zinc-500">Loading tools...</p>}
      {error && <p className="text-red-400">{error}</p>}
      <div className="grid sm:grid-cols-2 gap-3">
        {tools.map((t) => (
          <ToolCard key={t.name} tool={t} onUse={onUse} />
        ))}
      </div>
    </div>
  );
}

function SkillBuilder({
  form,
  setForm,
  onSave,
  onAssist,
  saving,
  assisting,
  notice,
  skills,
  onEdit,
  onDelete,
  onRun,
  editing,
  onNew,
}) {
  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="grid lg:grid-cols-2 gap-8">
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-semibold">{editing ? `Editing: ${editing}` : "New Skill"}</h2>
          {editing && (
            <button onClick={onNew} className="text-xs text-zinc-400 hover:text-zinc-200">
              + New skill
            </button>
          )}
        </div>

        <label className="block text-sm font-medium mb-1">Skill Name</label>
        <input
          value={form.name}
          onChange={update("name")}
          placeholder="summarize-and-save"
          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
        />
        <p className="text-xs text-zinc-600 mt-1">Lowercase letters, digits, single hyphens.</p>

        <label className="block text-sm font-medium mb-1 mt-4">Description</label>
        <textarea
          value={form.description}
          onChange={update("description")}
          rows={2}
          placeholder="Read a file, summarize it, and save the summary to a new file"
          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
        />
        <p className="text-xs text-zinc-600 mt-1">The AI reads this to decide when to use the skill.</p>

        <div className="flex items-center justify-between mt-4 mb-1">
          <label className="block text-sm font-medium">Instructions</label>
          <button
            onClick={onAssist}
            disabled={assisting}
            className="text-xs px-2.5 py-1 rounded-md bg-fuchsia-600/80 hover:bg-fuchsia-600 disabled:opacity-50"
          >
            {assisting ? "Generating..." : "AI-Assist"}
          </button>
        </div>
        <textarea
          value={form.instructions}
          onChange={update("instructions")}
          rows={14}
          placeholder={"## Steps\n\n1. Use the `read` tool to ...\n2. ...\n3. Use the `write` tool to ..."}
          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:border-indigo-500"
        />

        <div className="flex items-center gap-3 mt-4">
          <button
            onClick={onSave}
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-medium"
          >
            {saving ? "Saving..." : "Save Skill"}
          </button>
          {notice && <span className={"text-sm " + (notice.ok ? "text-emerald-400" : "text-red-400")}>{notice.text}</span>}
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-3">Saved Skills</h2>
        {skills.length === 0 && <p className="text-zinc-500 text-sm">No skills yet. Create one on the left.</p>}
        <div className="space-y-2">
          {skills.map((s) => (
            <div key={s.name} className="border border-zinc-800 rounded-xl p-3 bg-zinc-900/50">
              <code className="text-indigo-400 font-semibold">{s.name}</code>
              <p className="text-sm text-zinc-400 mt-0.5">{s.description}</p>
              <div className="flex gap-2 mt-2">
                <button onClick={() => onRun(s)} className="text-xs px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500">
                  Run
                </button>
                <button onClick={() => onEdit(s)} className="text-xs px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700">
                  Edit
                </button>
                <button onClick={() => onDelete(s)} className="text-xs px-2.5 py-1 rounded-md bg-red-900/60 hover:bg-red-800 text-red-200">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function OutputLine({ entry }) {
  if (entry.kind === "text") {
    return <pre className="whitespace-pre-wrap text-zinc-200">{entry.text}</pre>;
  }
  if (entry.kind === "tool_start") {
    return (
      <div className="text-amber-400">
        {"\u{1F527}"} [{entry.toolName}] {entry.args ? <span className="text-zinc-500">{JSON.stringify(entry.args)}</span> : null}
      </div>
    );
  }
  if (entry.kind === "tool_end") {
    return (
      <div className={entry.isError ? "text-red-400" : "text-emerald-400"}>
        {entry.isError ? "\u274C" : "\u2705"} [{entry.toolName}] {entry.isError ? "error" : "done"}
      </div>
    );
  }
  if (entry.kind === "status") return <div className="text-zinc-500 italic">{entry.text}</div>;
  if (entry.kind === "error") return <div className="text-red-400 font-medium">{entry.text}</div>;
  return null;
}

function SkillRunner({ skill, userInput, setUserInput, onRun, isRunning, output }) {
  const scrollRef = useRef(null);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [output]);

  if (!skill) {
    return <p className="text-zinc-500">Select a skill from the Builder tab and click Run.</p>;
  }

  return (
    <div>
      <h2 className="text-xl font-semibold">{skill.name}</h2>
      <p className="text-sm text-zinc-400 mt-1 mb-4">{skill.description}</p>

      <label className="block text-sm font-medium mb-1">User Input (optional)</label>
      <div className="flex gap-2">
        <input
          value={userInput}
          onChange={(e) => setUserInput(e.target.value)}
          placeholder="e.g. ./notes.txt"
          className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
        />
        <button
          onClick={onRun}
          disabled={isRunning}
          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-sm font-medium"
        >
          {isRunning ? "Running..." : "Run"}
        </button>
      </div>

      <div
        ref={scrollRef}
        className="mt-4 border border-zinc-800 rounded-xl bg-zinc-950 p-4 h-[460px] overflow-auto font-mono text-sm space-y-1"
      >
        {output.length === 0 && <p className="text-zinc-600">Output will stream here.</p>}
        {output.map((entry, i) => (
          <OutputLine key={i} entry={entry} />
        ))}
      </div>
    </div>
  );
}

function App() {
  const [activeTab, setActiveTab] = useState("tools");
  const [tools, setTools] = useState([]);
  const [toolsLoading, setToolsLoading] = useState(true);
  const [toolsError, setToolsError] = useState(null);

  const [skills, setSkills] = useState([]);
  const [form, setForm] = useState({ name: "", description: "", instructions: "" });
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [assisting, setAssisting] = useState(false);
  const [notice, setNotice] = useState(null);

  const [selectedSkill, setSelectedSkill] = useState(null);
  const [userInput, setUserInput] = useState("");
  const [runOutput, setRunOutput] = useState([]);
  const [isRunning, setIsRunning] = useState(false);

  const loadTools = useCallback(async () => {
    setToolsLoading(true);
    setToolsError(null);
    try {
      const { tools } = await api("/api/tools");
      setTools(tools);
    } catch (err) {
      setToolsError(err.message);
    } finally {
      setToolsLoading(false);
    }
  }, []);

  const loadSkills = useCallback(async () => {
    try {
      const { skills } = await api("/api/skills");
      setSkills(skills);
    } catch (err) {
      setNotice({ ok: false, text: err.message });
    }
  }, []);

  useEffect(() => {
    loadTools();
    loadSkills();
  }, [loadTools, loadSkills]);

  const useTool = (tool) => {
    setForm((f) => ({
      ...f,
      instructions: (f.instructions ? f.instructions.replace(/\s*$/, "\n") : "") + `- Use the \`${tool.name}\` tool to `,
    }));
    setActiveTab("builder");
  };

  const saveSkill = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const { name } = await api("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setNotice({ ok: true, text: `Saved as "${name}"` });
      setEditing(name);
      await loadSkills();
    } catch (err) {
      setNotice({ ok: false, text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const assist = async () => {
    setAssisting(true);
    setNotice(null);
    try {
      const { instructions } = await api("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, description: form.description, goal: form.description }),
      });
      setForm((f) => ({ ...f, instructions }));
    } catch (err) {
      setNotice({ ok: false, text: err.message });
    } finally {
      setAssisting(false);
    }
  };

  const editSkill = async (s) => {
    try {
      const { skill } = await api(`/api/skills/${encodeURIComponent(s.name)}`);
      setForm({ name: skill.name, description: skill.description, instructions: skill.instructions });
      setEditing(skill.name);
      setActiveTab("builder");
    } catch (err) {
      setNotice({ ok: false, text: err.message });
    }
  };

  const deleteSkill = async (s) => {
    if (!window.confirm(`Delete skill "${s.name}"?`)) return;
    try {
      await api(`/api/skills/${encodeURIComponent(s.name)}`, { method: "DELETE" });
      if (editing === s.name) newSkill();
      await loadSkills();
    } catch (err) {
      setNotice({ ok: false, text: err.message });
    }
  };

  const newSkill = () => {
    setForm({ name: "", description: "", instructions: "" });
    setEditing(null);
    setNotice(null);
  };

  const handleEvent = (event) => {
    setRunOutput((prev) => {
      const next = [...prev];
      switch (event.type) {
        case "agent_start":
          next.push({ kind: "status", text: "Agent started" });
          break;
        case "text_delta": {
          const last = next[next.length - 1];
          if (last && last.kind === "text") last.text += event.delta;
          else next.push({ kind: "text", text: event.delta });
          break;
        }
        case "tool_start":
          next.push({ kind: "tool_start", toolName: event.toolName, args: event.args });
          break;
        case "tool_end":
          next.push({ kind: "tool_end", toolName: event.toolName, isError: event.isError });
          break;
        case "agent_end":
          next.push({ kind: "status", text: "Agent finished" });
          break;
        case "done":
          next.push({ kind: "status", text: "Run complete" });
          break;
        case "error":
          next.push({ kind: "error", text: event.message + (event.detail ? ` (${event.detail})` : "") });
          break;
      }
      return next;
    });
  };

  const runSkill = async (skill, input) => {
    setSelectedSkill(skill);
    setRunOutput([]);
    setIsRunning(true);
    setActiveTab("runner");

    try {
      const response = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skillName: skill.name, userInput: input }),
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // SSE events are separated by a blank line. Process complete events only.
        let sep;
        while ((sep = buffer.indexOf("\n\n")) !== -1) {
          const chunk = buffer.slice(0, sep);
          buffer = buffer.slice(sep + 2);
          for (const line of chunk.split("\n")) {
            if (line.startsWith("data: ")) {
              try {
                handleEvent(JSON.parse(line.slice(6)));
              } catch {
                // ignore malformed line
              }
            }
          }
        }
      }
    } catch (err) {
      handleEvent({ type: "error", message: err.message });
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div>
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="max-w-6xl mx-auto px-6 py-8">
        {activeTab === "tools" && (
          <ToolsBrowser tools={tools} loading={toolsLoading} error={toolsError} onUse={useTool} />
        )}
        {activeTab === "builder" && (
          <SkillBuilder
            form={form}
            setForm={setForm}
            onSave={saveSkill}
            onAssist={assist}
            saving={saving}
            assisting={assisting}
            notice={notice}
            skills={skills}
            onEdit={editSkill}
            onDelete={deleteSkill}
            onRun={(s) => runSkill(s, "")}
            editing={editing}
            onNew={newSkill}
          />
        )}
        {activeTab === "runner" && (
          <SkillRunner
            skill={selectedSkill}
            userInput={userInput}
            setUserInput={setUserInput}
            onRun={() => runSkill(selectedSkill, userInput)}
            isRunning={isRunning}
            output={runOutput}
          />
        )}
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
