# Portfolio chatbot

Drop your CV and related `.pdf`, `.docx`, `.txt`, or `.md` files into [`documents/`](documents/). Use only content you want visitors to be able to ask about. The app sends the document text to OpenAI with each question. PDFs need selectable text, Word files use body paragraphs, and the combined text is limited to 100,000 characters.

## Run locally

Use Python 3.12 and set `OPENAI_API_KEY` in your shell.

```sh
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload --port 3000
```

```sh
curl -fsS http://localhost:3000/chat \
  -H 'Content-Type: application/json' \
  -d '{"question":"What projects have you worked on?"}'
```

## Deploy and embed

1. Commit and push the documents. In Render, create a **Blueprint** from this repository and enter `OPENAI_API_KEY` when prompted. Render uses [`render.yaml`](render.yaml) to build and run the service.
2. Add this script to your portfolio HTML. Replace the example host with your Render service hostname.

```html
<script defer src="https://YOUR-SERVICE.onrender.com/widget.js"></script>
```

Push updates to `documents/` and redeploy to refresh the chatbot's answers.
