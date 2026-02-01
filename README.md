# AI-Powered Chatbot for Customer Support

A full-stack customer support chatbot with natural language understanding, knowledge base integration, and **OpenAI GPT-4** for AI-generated responses.

## Tech Stack

- **Frontend:** React.js, Vite, Recharts
- **Backend:** Node.js, Express.js
- **Database:** MongoDB (local on Windows)
- **AI:** OpenAI GPT-4 API (required)
- **Real-time:** Socket.io

## Features

- **Chatbot UI** – Send messages and get responses with context-aware replies
- **Message queue** – Ordered processing of chat requests
- **Context tracking** – Conversation history maintained per session
- **AI logic** – Knowledge base for common FAQs; **OpenAI GPT-4** used for all other queries
- **Conversation logs** – View past conversations and messages
- **Analytics dashboard** – Charts (line, pie, bar), tables, and overview stats

---

## Windows setup

### 1. Install MongoDB locally (Windows)

1. **Download MongoDB Community Server**
   - Go to: https://www.mongodb.com/try/download/community
   - Choose **Windows**, then **msi**, and download the latest version.

2. **Run the installer**
   - Choose **Complete** installation.
   - Optionally install **MongoDB Compass** (GUI).
   - Install as a **Windows Service** so it starts automatically (recommended).

3. **Verify MongoDB is running**
   - Open **Command Prompt** or **PowerShell** (as Administrator if needed):
   ```powershell
   # If installed as a service:
   net start MongoDB

   # Check that mongod is listening on port 27017:
   # Open http://localhost:27017 in a browser – you should see "It looks like you are trying to access MongoDB over HTTP..."
   ```
   - Default local connection string: `mongodb://localhost:27017`

4. **Create a data directory (if not using the service)**
   - If you run `mongod` manually, ensure `C:\data\db` exists, or run:
   ```powershell
   mkdir C:\data\db
   mongod --dbpath C:\data\db
   ```

### 2. Get an OpenAI API key

1. Sign in at [platform.openai.com](https://platform.openai.com/).
2. Go to **API keys** → **Create new secret key**.
3. Copy the key (starts with `sk-`). You won’t see it again.
4. Ensure your account has access to GPT-4 (billing may be required).

---

## Setup

### 1. Backend

1. Copy the example env file and add your **OpenAI API key** and **MongoDB URI**:

```powershell
cd C:\Users\Bhaskar\ai-chatbot-support\server
copy .env.example .env
notepad .env
```

2. In `server\.env`, set at least:

```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/chatbot-support
OPENAI_API_KEY=sk-your-actual-key-here
```

3. Install dependencies and start the server:

```powershell
npm install
npm run dev
```

Server runs at **http://localhost:5000**. The server **will not start** without a valid `OPENAI_API_KEY`.  
**Important:** The frontend proxies `/api` to the backend. If you see "ECONNREFUSED" or proxy errors, start the backend first in a separate terminal.

### 2. Frontend

Open a **new** PowerShell window:

```powershell
cd C:\Users\Bhaskar\ai-chatbot-support\client
npm install
npm run dev
```

Client runs at **http://localhost:3000** and is proxied to the API.

### 3. Environment variables (server/.env)

| Variable         | Description                                                | Required |
|------------------|------------------------------------------------------------|----------|
| `PORT`           | Server port (default: 5000)                                | No       |
| `MONGODB_URI`    | Local MongoDB: `mongodb://localhost:27017/chatbot-support` | Yes      |
| `OPENAI_API_KEY` | Your OpenAI API key (starts with `sk-`)                     | **Yes** |
| `OPENAI_MODEL`   | Model (default: `gpt-4o`)                                  | No       |
| `CLIENT_URL`     | Frontend URL for CORS (optional)                            | No       |

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST   | `/api/chat/message` | Send a message (body: `{ sessionId, content }`) |
| GET    | `/api/conversations` | List conversations (query: `page`, `limit`, `sessionId`) |
| GET    | `/api/conversations/:id` | Get one conversation with messages |
| GET    | `/api/conversations/:id/messages` | Get messages for a conversation |
| GET    | `/api/analytics/overview` | Analytics overview (optional `from`, `to`) |
| GET    | `/api/analytics/events` | Event list (optional `type`, `limit`) |
| GET    | `/api/health` | Health check |

## Project Structure

```
ai-chatbot-support/
├── client/                 # React frontend
│   ├── src/
│   │   ├── pages/          # Chat, Conversations, Analytics
│   │   ├── api.js          # API client
│   │   └── App.jsx
│   └── package.json
├── server/                 # Express backend
│   ├── src/
│   │   ├── config/         # DB connection
│   │   ├── models/         # Conversation, Message, AnalyticsEvent
│   │   ├── routes/         # chat, conversations, analytics
│   │   ├── services/       # messageQueue, knowledgeBase, aiService
│   │   └── socket/         # Socket.io handlers
│   └── package.json
└── README.md
```

## Deliverables

- [x] Chatbot UI
- [x] Conversation logs view
- [x] Analytics view
- [x] API endpoints
- [x] README

## OpenAI GPT-4

The app uses **OpenAI GPT-4** for all non–knowledge-base replies. The default model is `gpt-4o`. To use a different model (e.g. `gpt-4`, `gpt-4-turbo`), set `OPENAI_MODEL` in `server/.env` or edit `server/src/services/aiService.js`.

## Troubleshooting

**"ECONNREFUSED" / http proxy error**  
- The backend is not running. Start it first: `cd server && npm run dev` (port 5000). Then start the frontend: `cd client && npm run dev`.

**"Sorry, I encountered an error" (Fallback)**  
- Check the **server console** for the real error (e.g. invalid API key, rate limit).
- Ensure `OPENAI_API_KEY` in `server/.env` is correct and starts with `sk-`.
- Ensure your OpenAI account has GPT-4 access and billing enabled if required.

## License

MIT
