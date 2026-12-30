import React, { useState, useRef, useEffect } from "react";
import ForceGraph3D from "react-force-graph-3d";
import SpriteText from "three-spritetext";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ShieldAlert,
  Plus,
  MessageSquare,
  Paperclip,
  Send,
  Mic,
  Box,
  LogIn,
  LogOut,
  X,
  Trash2,
  Activity,
  FileText,
  User,
} from "lucide-react";

const NODE_COLORS = {
  ioc: "#ff4d6d",
  asset: "#4cc9f0",
  technique: "#f77f00",
  mitigation: "#2ec4b6",
};

const createNewThread = () => ({
  id: Date.now().toString(),
  title: "New Investigation",
  messages: [
    {
      role: "assistant",
      text: "Hey! Upload a log file, paste an alert, or ask me anything about MITRE ATT&CK and OWASP. Click **3D Attack Graph** anytime to visualize the attack path.",
    },
  ],
});

export default function App() {
  // User Login State (persisted in localStorage)
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("cybersathi_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [showLogin, setShowLogin] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginName, setLoginName] = useState("");

  // Multi-thread Chat State
  const [threads, setThreads] = useState(() => {
    const saved = localStorage.getItem("cybersathi_threads");
    return saved ? JSON.parse(saved) : [createNewThread()];
  });
  const [activeId, setActiveId] = useState(() => threads[0]?.id || "");
  const activeThread = threads.find((t) => t.id === activeId) || threads[0];

  // Input & File Upload State
  const [input, setInput] = useState("");
  const [attachedFile, setAttachedFile] = useState(null);
  const [chatLoading, setChatLoading] = useState(false);

  // 3D Graph State
  const [show3D, setShow3D] = useState(false);
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [graphLoading, setGraphLoading] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);

  const fileInputRef = useRef(null);
  const chatEndRef = useRef(null);
  const fgRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("cybersathi_threads", JSON.stringify(threads));
  }, [threads]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread?.messages, chatLoading]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (!loginEmail.trim()) return;
    const u = {
      name: loginName.trim() || loginEmail.split("@")[0],
      email: loginEmail.trim(),
    };
    setUser(u);
    localStorage.setItem("cybersathi_user", JSON.stringify(u));
    setShowLogin(false);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("cybersathi_user");
  };

  const handleNewChat = () => {
    const newThread = createNewThread();
    setThreads((prev) => [newThread, ...prev]);
    setActiveId(newThread.id);
    setAttachedFile(null);
    setInput("");
  };

  const handleDeleteThread = (e, id) => {
    e.stopPropagation();
    const filtered = threads.filter((t) => t.id !== id);
    if (filtered.length === 0) {
      const fresh = createNewThread();
      setThreads([fresh]);
      setActiveId(fresh.id);
    } else {
      setThreads(filtered);
      if (activeId === id) setActiveId(filtered[0].id);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setAttachedFile({
        name: file.name,
        content: String(event.target?.result || "").slice(0, 6000),
      });
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleVoiceInput = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      alert("Voice input is not supported in this browser. Try Chrome or Edge.");
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "en-US";
    rec.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.start();
  };

  const sendMessage = async (e) => {
    e?.preventDefault();
    if ((!input.trim() && !attachedFile) || chatLoading) return;

    const userText = input.trim();
    const fileName = attachedFile?.name || null;
    const fileContext = attachedFile
      ? `\n\n[Attached File: ${attachedFile.name}]\n${attachedFile.content}`
      : "";
    const fullMessage = userText || `Analyze this uploaded file: ${fileName}`;
    const combinedContext = `${userText}${fileContext}`;

    setInput("");
    setAttachedFile(null);

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== activeThread.id) return t;
        const isFirstUserMsg = t.messages.length === 1;
        return {
          ...t,
          title: isFirstUserMsg ? fullMessage.slice(0, 32) : t.title,
          messages: [
            ...t.messages,
            { role: "user", text: fullMessage, file: fileName },
          ],
        };
      })
    );
    setChatLoading(true);

    try {
      const res = await fetch("http://127.0.0.1:8000/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: fullMessage,
          log_context: combinedContext,
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`HTTP ${res.status}: ${errText}`);
      }
      const data = await res.json();
      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id
            ? {
                ...t,
                messages: [
                  ...t.messages,
                  { role: "assistant", text: data.reply },
                ],
              }
            : t
        )
      );
    } catch (err) {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id
            ? {
                ...t,
                messages: [
                  ...t.messages,
                  {
                    role: "assistant",
                    text: `Error: ${err.message}`,
                  },
                ],
              }
            : t
        )
      );
    } finally {
      setChatLoading(false);
    }
  };

  const generate3DFromChat = async () => {
    const lastUserMsg = [...(activeThread?.messages || [])]
      .reverse()
      .find((m) => m.role === "user");
    const logText =
      input.trim() ||
      lastUserMsg?.text ||
      "Failed SSH login attempts from 185.220.101.4 targeting prod-auth-01 (root).";

    setShow3D(true);
    setGraphLoading(true);
    setSelectedNode(null);

    try {
      const res = await fetch("http://127.0.0.1:8000/api/triage-3d", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ log_text: logText }),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`HTTP ${res.status}: ${errText}`);
      }
      const data = await res.json();
      setGraphData({ nodes: data.nodes || [], links: data.links || [] });
    } catch (err) {
      alert(`Backend error: ${err.message}`);
    } finally {
      setGraphLoading(false);
    }
  };

  const handleNodeClick = (node) => {
    setSelectedNode(node);
    if (fgRef.current) {
      const distance = 120;
      const distRatio = 1 + distance / Math.hypot(node.x, node.y, node.z);
      fgRef.current.cameraPosition(
        { x: node.x * distRatio, y: node.y * distRatio, z: node.z * distRatio },
        node,
        900
      );
    }
  };

  return (
    <div style={{ display: "flex", width: "100vw", height: "100vh", background: "#0b0f19" }}>
      {/* LEFT SIDEBAR */}
      <aside
        style={{
          width: 260,
          background: "#070a12",
          borderRight: "1px solid #1e293b",
          display: "flex",
          flexDirection: "column",
          padding: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px 14px" }}>
          <ShieldAlert size={22} color="#38bdf8" />
          <span style={{ fontWeight: 700, fontSize: 16 }}>CyberSathi</span>
        </div>

        <button
          onClick={handleNewChat}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            width: "100%",
            padding: "10px 12px",
            background: "#131b2e",
            color: "#e2e8f0",
            border: "1px solid #1e293b",
            borderRadius: 10,
            cursor: "pointer",
            fontSize: 13.5,
            fontWeight: 500,
            marginBottom: 14,
          }}
        >
          <Plus size={16} /> New Chat
        </button>

        <div style={{ fontSize: 11, textTransform: "uppercase", color: "#64748b", padding: "0 8px 6px", letterSpacing: 0.6 }}>
          Recent Chats
        </div>

        <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
          {threads.map((t) => (
            <div
              key={t.id}
              onClick={() => setActiveId(t.id)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "8px 10px",
                borderRadius: 8,
                cursor: "pointer",
                background: t.id === activeThread.id ? "#172036" : "transparent",
                color: t.id === activeThread.id ? "#fff" : "#94a3b8",
                fontSize: 13,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, overflow: "hidden" }}>
                <MessageSquare size={14} style={{ flexShrink: 0 }} />
                <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {t.title}
                </span>
              </div>
              <Trash2
                size={13}
                color="#64748b"
                onClick={(e) => handleDeleteThread(e, t.id)}
                style={{ flexShrink: 0 }}
              />
            </div>
          ))}
        </div>

        {/* User / Login Footer */}
        <div style={{ borderTop: "1px solid #1e293b", paddingTop: 10, marginTop: 8 }}>
          {user ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 8px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, overflow: "hidden" }}>
                <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#0284c7", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 12 }}>
                  {user.name[0].toUpperCase()}
                </div>
                <div style={{ overflow: "hidden" }}>
                  <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.name}</div>
                  <div style={{ fontSize: 11, color: "#64748b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.email}</div>
                </div>
              </div>
              <LogOut size={16} color="#94a3b8" style={{ cursor: "pointer" }} onClick={handleLogout} />
            </div>
          ) : (
            <button
              onClick={() => setShowLogin(true)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                width: "100%",
                padding: "9px 12px",
                background: "#0284c7",
                color: "#fff",
                border: "none",
                borderRadius: 8,
                cursor: "pointer",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <LogIn size={15} /> Log in
            </button>
          )}
        </div>
      </aside>

      {/* MAIN WORKSPACE */}
      <main style={{ flex: 1, display: "flex", flexDirection: "column", position: "relative", overflow: "hidden" }}>
        {/* Top Bar */}
        <header
          style={{
            height: 54,
            borderBottom: "1px solid #1e293b",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 20px",
            background: "#0b0f19",
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 600, color: "#cbd5e1" }}>
            {activeThread?.title}
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button
              onClick={generate3DFromChat}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "7px 14px",
                borderRadius: 8,
                border: "1px solid rgba(56, 189, 248, 0.35)",
                background: show3D ? "#0284c7" : "#131b2e",
                color: "#fff",
                fontSize: 12.5,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {graphLoading ? <Activity size={14} /> : <Box size={14} />}
              {graphLoading ? "Mapping..." : "3D Attack Graph"}
            </button>
            {show3D && (
              <button
                onClick={() => setShow3D(false)}
                style={{
                  padding: "7px 12px",
                  borderRadius: 8,
                  border: "1px solid #1e293b",
                  background: "transparent",
                  color: "#94a3b8",
                  fontSize: 12.5,
                  cursor: "pointer",
                }}
              >
                Back to Chat
              </button>
            )}
          </div>
        </header>

        {/* CENTER CONTENT: Chat OR 3D Graph */}
        {show3D ? (
          <div style={{ flex: 1, position: "relative", background: "#060b14" }}>
            <ForceGraph3D
              ref={fgRef}
              graphData={graphData}
              backgroundColor="#060b14"
              nodeLabel={(n) => `${n.label} (${n.type})`}
              nodeColor={(n) => NODE_COLORS[n.type] || "#aaa"}
              nodeVal={(n) => (n.severity === "high" ? 10 : n.severity === "medium" ? 6 : 4)}
              nodeThreeObjectExtend={true}
              nodeThreeObject={(node) => {
                const sprite = new SpriteText(node.label);
                sprite.color = "#e2e8f0";
                sprite.textHeight = 4;
                sprite.backgroundColor = "rgba(6, 11, 20, 0.75)";
                sprite.padding = 2;
                sprite.borderRadius = 3;
                sprite.position.set(0, 12, 0);
                return sprite;
              }}
              linkDirectionalParticles={2}
              linkDirectionalParticleSpeed={0.006}
              linkColor={() => "rgba(76, 201, 240, 0.45)"}
              onNodeClick={handleNodeClick}
            />

            {/* Compact Color Legend */}
            <div
              style={{
                position: "absolute",
                top: 16,
                left: 16,
                background: "rgba(10, 18, 32, 0.88)",
                backdropFilter: "blur(10px)",
                border: "1px solid #1e293b",
                borderRadius: 10,
                padding: "10px 14px",
                display: "flex",
                flexDirection: "column",
                gap: 6,
                fontSize: 12,
                color: "#cbd5e1",
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", marginBottom: 2 }}>
                Legend
              </div>
              {[
                ["IOC (Attacker / Clue)", NODE_COLORS.ioc],
                ["Asset (Target)", NODE_COLORS.asset],
                ["Technique (ATT&CK)", NODE_COLORS.technique],
                ["Mitigation (Fix)", NODE_COLORS.mitigation],
              ].map(([label, color]) => (
                <div key={label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 10, height: 10, borderRadius: "50%", background: color, display: "inline-block" }} />
                  <span>{label}</span>
                </div>
              ))}
            </div>

            {selectedNode && (
              <div
                style={{
                  position: "absolute",
                  bottom: 20,
                  left: 20,
                  width: 340,
                  background: "rgba(10, 18, 32, 0.92)",
                  backdropFilter: "blur(12px)",
                  border: `1px solid ${NODE_COLORS[selectedNode.type] || "#38bdf8"}`,
                  borderRadius: 12,
                  padding: 16,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 11, textTransform: "uppercase", color: NODE_COLORS[selectedNode.type], fontWeight: 700 }}>
                    {selectedNode.type} • {selectedNode.severity}
                  </span>
                  <X size={16} style={{ cursor: "pointer" }} onClick={() => setSelectedNode(null)} />
                </div>
                <h3 style={{ margin: "6px 0", fontSize: 15 }}>{selectedNode.label}</h3>
                <p style={{ margin: 0, fontSize: 12.5, color: "#cbd5e1", lineHeight: 1.45 }}>
                  {selectedNode.details}
                </p>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Chat Messages */}
            <div style={{ flex: 1, overflowY: "auto", padding: "24px 0" }}>
              <div style={{ maxWidth: 780, margin: "0 auto", padding: "0 20px", display: "flex", flexDirection: "column", gap: 18 }}>
                {activeThread?.messages.map((m, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      justifyContent: m.role === "user" ? "flex-end" : "flex-start",
                    }}
                  >
                    <div
                      style={{
                        maxWidth: m.role === "user" ? "82%" : "95%",
                        padding: m.role === "user" ? "12px 16px" : "6px 8px",
                        borderRadius: m.role === "user" ? "16px 16px 4px 16px" : "12px",
                        background: m.role === "user" ? "#1e293b" : "transparent",
                        border: m.role === "user" ? "1px solid #334155" : "none",
                        color: "#e2e8f0",
                        fontSize: 14.5,
                        lineHeight: 1.6,
                      }}
                    >
                      {m.file && (
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "#0f172a", padding: "4px 8px", borderRadius: 6, fontSize: 12, color: "#38bdf8", marginBottom: 8 }}>
                          <FileText size={13} /> {m.file}
                        </div>
                      )}
                      {m.role === "assistant" ? (
                        <div className="markdown-body">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {m.text}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <div style={{ whiteSpace: "pre-wrap" }}>{m.text}</div>
                      )}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div style={{ color: "#94a3b8", fontSize: 13.5, paddingLeft: 16 }}>
                    CyberSathi is analyzing...
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            </div>

            {/* Bottom Prompt Composer (ChatGPT / Gemini style) */}
            <div style={{ padding: "12px 20px 22px" }}>
              <form
                onSubmit={sendMessage}
                style={{
                  maxWidth: 780,
                  margin: "0 auto",
                  background: "#131b2e",
                  border: "1px solid #243047",
                  borderRadius: 16,
                  padding: "10px 12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                {attachedFile && (
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 6, alignSelf: "flex-start", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "4px 10px", fontSize: 12, color: "#38bdf8" }}>
                    <FileText size={13} />
                    {attachedFile.name}
                    <X size={13} style={{ cursor: "pointer", color: "#94a3b8" }} onClick={() => setAttachedFile(null)} />
                  </div>
                )}

                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept=".log,.txt,.json,.csv,.md,.py,.js"
                    style={{ display: "none" }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Upload log or code file"
                    style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer", padding: 6 }}
                  >
                    <Paperclip size={18} />
                  </button>

                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask CyberSathi, paste a log, or upload a file..."
                    style={{
                      flex: 1,
                      background: "transparent",
                      border: "none",
                      color: "#e2e8f0",
                      fontSize: 14.5,
                      padding: "6px 4px",
                    }}
                  />

                  <button
                    type="button"
                    onClick={handleVoiceInput}
                    title="Voice input"
                    style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer", padding: 6 }}
                  >
                    <Mic size={18} />
                  </button>

                  <button
                    type="submit"
                    disabled={chatLoading}
                    style={{
                      background: "#38bdf8",
                      color: "#000",
                      border: "none",
                      borderRadius: 10,
                      width: 34,
                      height: 34,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <Send size={16} />
                  </button>
                </div>
              </form>
            </div>
          </>
        )}
      </main>

      {/* LOGIN MODAL */}
      {showLogin && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
          }}
        >
          <form
            onSubmit={handleLogin}
            style={{
              width: 360,
              background: "#0f172a",
              border: "1px solid #1e293b",
              borderRadius: 14,
              padding: 24,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 16 }}>
                <User size={18} color="#38bdf8" /> Sign in to CyberSathi
              </div>
              <X size={18} style={{ cursor: "pointer", color: "#94a3b8" }} onClick={() => setShowLogin(false)} />
            </div>

            <input
              type="text"
              placeholder="Your name"
              value={loginName}
              onChange={(e) => setLoginName(e.target.value)}
              style={{ background: "#0b0f19", border: "1px solid #1e293b", borderRadius: 8, padding: 10, color: "#fff", fontSize: 13.5 }}
            />
            <input
              type="email"
              required
              placeholder="Email address"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              style={{ background: "#0b0f19", border: "1px solid #1e293b", borderRadius: 8, padding: 10, color: "#fff", fontSize: 13.5 }}
            />
            <button
              type="submit"
              style={{ background: "#0284c7", color: "#fff", border: "none", borderRadius: 8, padding: 10, fontWeight: 600, cursor: "pointer" }}
            >
              Continue
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
