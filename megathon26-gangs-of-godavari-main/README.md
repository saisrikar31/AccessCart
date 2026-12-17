# AccessCart — Inclusive & Multilingual Commerce Platform

> **Megathon X Hackathon Project**  
> Team: Gangs of Godavari  
> Powered by **AnuvaadHub AI** (ASR, MT, TTS, OCR)

---

## 🌟 Overview

**AccessCart** is an accessibility-first multilingual e-commerce platform designed to remove barriers for India's diverse linguistic population and users with accessibility needs. 

Integrating **AnuvaadHub AI** models directly into a modern commerce experience, AccessCart enables users to:
1. **Search & Talk with Voice (ASR)**: Real-time 16-bit PCM WAV microphone recording and audio transcription for **English**, **Hindi**, and **Telugu**.
2. **Read Any Product in Their Native Language (Machine Translation)**: Seamless translation across all 4 configured language pairs:
   - English $\to$ Hindi (`en-hi`)
   - Hindi $\to$ English (`hi-en`)
   - English $\to$ Telugu (`en-te`)
   - Telugu $\to$ English (`te-en`)
3. **Listen to Product Descriptions & Reviews (Text-to-Speech)**: High-fidelity speech synthesis in **English**, **Hindi**, and **Telugu** with natural female and male voices.
4. **Scan Physical Product Labels & Packaging (OCR)**: Instant optical character recognition from uploaded images for English, Hindi (Devanagari), and Telugu scripts.
5. **Smart Shopping AI Assistant**: Voice-enabled conversational shopping assistant with speech-to-text queries and read-aloud spoken answers.

---

## 🏗️ Architecture

```
                                  ┌───────────────────────────┐
                                  │   AccessCart Frontend     │
                                  │ (React 19 + Vite + TW)    │
                                  │   http://localhost:5173   │
                                  └─────────────┬─────────────┘
                                                │ REST / FormData
                                                ▼
                                  ┌───────────────────────────┐
                                  │    AccessCart Backend     │
                                  │  (Express + TypeScript)   │
                                  │   http://localhost:4000   │
                                  └─────────────┬─────────────┘
                                                │ access-token
                                                ▼
                       ┌─────────────────────────────────────────────┐
                       │           AnuvaadHub AI Services            │
                       ├──────────────┬──────────────┬───────────────┤
                       │  Speech ASR  │  Translate   │   TTS Voice   │
                       │ (en, hi, te) │ (4 MT Pairs) │ (en, hi, te)  │
                       ├──────────────┴──────────────┴───────────────┤
                       │               Document OCR                  │
                       │               (en, hi, te)                  │
                       └─────────────────────────────────────────────┘
```

---

## 🚀 Quick Start (Running Locally)

### Prerequisites
- Node.js (v18+ recommended)
- `npm`

### 1. Start the Backend Server
```bash
cd backend
npm install
npm run dev
```
- Backend runs on: `http://localhost:4000`
- Integrations Health: `http://localhost:4000/api/health/integrations`

### 2. Start the Frontend Application
```bash
cd frontend
npm install
npm run dev
```
- Frontend application runs on: `http://localhost:5173`

---

## 🧪 Testing & Validation

### Backend Test Suite & Offline Coverage
```bash
cd backend
npm test       # 49 Vitest tests passing with 82.9% code coverage
npm run lint   # Strict TypeScript checks passing (tsc --noEmit)
npm run build  # Production TypeScript compilation passing
```

### Frontend Typecheck & Production Build
```bash
cd frontend
npm run lint   # Oxlint code inspection passing
npm run build  # TypeScript bundle & Vite production build passing
```

---

## 🎯 Hackathon Live Demo Walkthrough

### Act 1: The Landing Page
- Open `http://localhost:5173`.
- Observe the **Live AnuvaadHub AI Status Pill** in the hero header confirming model readiness (`3 ASR, 4 MT, 3 TTS, 3 OCR`).
- Explore the **Core Capabilities** matrix and accessibility design adaptations.

### Act 2: AnuvaadHub AI Studio (`/tools`)
- Click **"Launch AI Studio"** in the top navigation.
- **Tab 1 — Machine Translation**:
  - Click any quick sample (e.g., *"This is a high quality organic cotton shirt"* $\to$ Telugu).
  - Click **Translate Text** to see live output.
  - Click **"Speak translation in TTS"** to pipe the result directly into speech synthesis!
- **Tab 2 — Speech-to-Text (ASR)**:
  - Click **"Start Recording"**, speak into your microphone in English/Hindi/Telugu, and click **"Stop Recording"**.
  - Or click **"Load Synthetic Test Audio"** or upload a `.wav` file ($\le 20$s).
  - Click **"Transcribe Audio"** to observe real-time speech recognition.
- **Tab 3 — Text-to-Speech (TTS)**:
  - Click a sample prompt in Hindi or Telugu.
  - Choose female or male voice and click **"Synthesize Speech"**.
  - Play back audio directly using the custom in-browser player or download the `.wav`.
- **Tab 4 — Image OCR**:
  - Upload a product label or ingredient photo (`.png` / `.jpg`).
  - Select script language (`Telugu`, `Hindi`, `English`).
  - Click **"Extract Text"** to parse printed text, then copy or send to Translation.

### Act 3: Voice-Enabled Shopping Assistant (`/assistant`)
- Navigate to the **Shopping Assistant**.
- Click the microphone icon to ask a query by voice (e.g. *"Show me comfortable cotton clothing"*).
- Speech is automatically transcribed via ASR and answered by the AI assistant.
- Click the **"Listen"** button on any assistant message to hear the response read aloud via TTS.

### Act 4: Product Detail Page Voice Read-Aloud (`/products/:id`)
- Open any product from the catalogue.
- Click **"Listen to Description (TTS)"** to hear the product details voiced in your preferred language.
- Click **"Translate Description in Studio"** to cross-examine multilingual translations.

---

## 🔒 Security & Best Practices
- **Credential Isolation**: All AnuvaadHub API tokens remain secure in `backend/config/anuvaadhub.json` and server environment variables. Zero credentials exposed to browser clients.
- **Strict Multipart Compliance**: Browser audio and image uploads preserve natural boundary headers without overriding `Content-Type`.
- **Honest Diagnostics**: Error boundaries report actionable, user-friendly diagnostic messages without fabricating fake responses.
