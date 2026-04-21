# Project Replication Steps: Soccer AI Expert RAG

This document outlines the steps to replicate the AI-powered Soccer RAG (Retrieval-Augmented Generation) system.

## Prerequisites
- **Ollama**: Installed and running on `localhost:11434`.
- **Models**: pull both:
  - `ollama pull qwen3.5:0.8b` (for generation)
  - `ollama pull nomic-embed-text` (for embeddings)
- **Node.js**: v18+ recommended.

## Step 1: Knowledge Base Setup
1. Create a directory named `knowledge`.
2. Create `knowledge/docs.txt` and populate it with Soccer-specific information (rules, positions, scoring, and major tournaments).
   - *Note: Focus exclusively on Association Football (Soccer).*

## Step 2: Backend Development
1. **Install Dependencies**:
   In the project root, run:
   ```bash
   npm install express cors @langchain/ollama @langchain/core @langchain/community langchain fs-extra
   npm install -D concurrently nodemon ts-node typescript @types/express @types/cors @types/fs-extra @types/node
   ```
2. **Setup Scripts in `package.json`**:
   Add the following to your root `package.json` scripts:
   ```json
   "scripts": {
     "server": "nodemon --exec ts-node scripts/rag-server.ts",
     "frontend": "npm run dev --prefix frontend",
     "rag:server": "concurrently \"npm run server\" \"npm run frontend\""
   }
   ```
3. **Create Backend Script**:
   Create `scripts/rag-server.ts` and implement the RAG chain using `OllamaEmbeddings` and `MemoryVectorStore`.
   - **Persona**: Set as "Soccer expert bot".
   - **Guardrail**: Handle non-soccer queries with: `"I dont know anyone except Soccer."`
   - *Tech Tip: You may need `// @ts-ignore` for the `MemoryVectorStore` import if type definitions are missing.*

## Step 3: Frontend Development
1. **Initialize React Project**:
   ```bash
   npx create-vite frontend --template react-ts
   ```
2. **Install Frontend Tools**:
   ```bash
   cd frontend
   npm install axios lucide-react
   ```
3. **Build the UI**:
   - Implement `App.tsx` with a chatbot interface using `axios` to talk to the backend on `port 3001`.
   - Use `App.css` for premium styling (Dark mode, gradients, and custom animations).

## Step 4: Running the Project
1. **Launch the Application**:
   From the project root, run:
   ```bash
   npm run rag:server
   ```
2. **Interact**:
   Open the browser to the Vite dev URL (typically `http://localhost:5173`) and start chatting with the Soccer AI Expert!

## Important Notes
- **Guardrails**: The model is strictly instructed to deny non-soccer queries to maintain topical focus.
- **Local LLM**: Ensure Ollama is running (`ollama serve`) before launching the RAG server.
- **Port Matching**: ensure the backend is on `3001` and the frontend points to that URL.
