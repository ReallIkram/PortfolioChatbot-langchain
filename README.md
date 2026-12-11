# Portfolio chatbot

Add your CV and related `.pdf`, `.docx`, `.txt`, or `.md` files to [`documents/`](documents/). The app selects excerpts for each question, and Groq writes the reply. The React widget sends up to four recent turns for follow-up context. Use documents you're comfortable sending to Groq and discussing with visitors. PDFs need selectable text, Word files use body paragraphs, and the combined text is limited to 100,000 characters.

## Run locally

Use Python 3.12 and Node 24. Add `GROQ_API_KEY=your_key` to a local `.env` file next to `app.py`.

```sh
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
npm ci
npm run build
uvicorn app:app --reload --port 3000
```

Open `http://localhost:3000/` and click **Chat**. Run `npm run build` again after editing the widget. You can also call the same API directly.

```sh
curl -fsS http://localhost:3000/chat \
  -H 'Content-Type: application/json' \
  -d '{"question":"What projects have you worked on?"}'
```

## Deploy and embed

1. Commit and push the documents. In Render, create a **Blueprint** from this repository and set `GROQ_API_KEY`. The Docker build packages the React widget and Python API together. If you already created a native Python Render service, create a Docker service from this Blueprint.
2. Add this script to your portfolio HTML. Replace the example host with your Render service hostname.

```html
<script defer src="https://YOUR-SERVICE.onrender.com/widget.js"></script>
```

If the old button still appears after Render deploys the new commit, remove any local copy of the widget and use `/widget.js?v=2` in your embed to bypass the old cached URL. The floating button and the open panel’s header are both drag handles.

The widget inherits your font and uses Bootstrap’s theme colors when available. To match a custom theme, set `--portfolio-chat-accent`, `--portfolio-chat-surface`, `--portfolio-chat-background`, `--portfolio-chat-text`, and `--portfolio-chat-border` in your portfolio CSS.

Push updates to `documents/` and redeploy to refresh the chatbot's answers.
