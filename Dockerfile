FROM node:24-bookworm-slim AS widget
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY widget.jsx widget.css ./
RUN npm run build

FROM python:3.12-slim-bookworm
WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py ./
COPY documents ./documents
COPY --from=widget /app/dist ./dist
CMD ["sh", "-c", "exec uvicorn app:app --host 0.0.0.0 --port ${PORT:-3000}"]
