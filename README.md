# CyberSathi — 3D RAG Cybersecurity Triage & Attack Graph

CyberSathi is an AI-powered cybersecurity log triage assistant and interactive **3D Attack Graph** built with **FastAPI**, **React (Vite)**, **ChromaDB + BM25 Hybrid RAG**, and the **Groq API**. It helps beginners and SOC analysts paste logs or upload alerts, get clean MITRE ATT&CK / OWASP mappings in Markdown, and visually inspect the full attack chain in 3D space.

## Features

- **3D Attack Graph Visualization:** Maps alerts into interactive 3D node-link graphs using `react-force-graph-3d` and `three-spritetext` with floating labels, directional particles, a color-coded legend, and click-to-zoom node details:
  - 🔴 **IOC** (Attacker IPs, encoded payloads, clues)
  - 🔵 **Asset** (Targeted hosts and parent processes)
  - 🟠 **Technique** (MITRE ATT&CK tactics & IDs)
  - 🟢 **Mitigation** (Recommended defenses and fixes)
- **Clean Markdown Triage Chat:** Styled dark-mode responses rendered with `react-markdown` and `remark-gfm` for structured tables, headings, inline code chips, and step-by-step containment plans.
- **Hybrid RAG Backend:** FastAPI backend combining dense vector search (ChromaDB) and keyword search (BM25) over cybersecurity documentation (MITRE ATT&CK, OWASP Top 10, NIST basics).
- **Multi-Thread History, File Uploads & Voice Input:** Persistent chat threads via `localStorage`, `.log`/`.txt`/`.json` file upload support, and browser speech-to-text input.
- **One-Click Dual-Server Launcher:** Includes `start.bat` to launch both the FastAPI backend (`:8000`) and Vite React frontend (`:5173`) simultaneously on Windows.

## Tech Stack

- **Frontend:** React, Vite, `react-force-graph-3d`, `three-spritetext`, `react-markdown`, `remark-gfm`, `lucide-react`
- **Backend:** Python, FastAPI, Uvicorn, Groq API
- **Retrieval (RAG):** ChromaDB, BM25

## Project Structure

```text
CyberSathi/
├── api.py                 # FastAPI backend (/api/chat & /api/triage-3d)
├── start.bat              # One-click Windows launcher for both servers
├── .gitignore
├── docs/                  # Cybersecurity knowledge base (MITRE, OWASP, NIST)
└── cybersathi-3d/         # React + Vite frontend
    ├── package.json
    └── src/
        ├── App.jsx        # Main chat + 3D Attack Graph UI
        └── index.css      # Dark-mode & Markdown table styling
