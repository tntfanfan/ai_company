FROM 10.132.11.99:5000/rh-app-runtime:0.0.5
COPY rh_vc_cc /workspace/rh_vc_cc
RUN mkdir -p /workspace/pocketbase-bin/logs /workspace/rh_vc_cc/logs /workspace/app/logs
RUN python3 - <<'PY'
from pathlib import Path

config = Path("/workspace/app/vite.config.ts")
if config.is_file():
    text = config.read_text()
    if "allowedHosts" not in text:
        text = text.replace(
            "export default defineConfig({\n  plugins: [react()],",
            "export default defineConfig({\n  plugins: [react()],\n  server: {\n    allowedHosts: true,\n  },",
        )
        config.write_text(text)
PY
COPY <<'EOF' /usr/local/bin/start-preview.sh
#!/usr/bin/env bash
set -euo pipefail
cd /workspace/app
PORT="${PORT:-8000}"
echo "[preview] cleaning port ${PORT}"
PIDS="$(lsof -ti tcp:${PORT} 2>/dev/null || true)"
if [ -n "${PIDS}" ]; then
  echo "[preview] killing stale processes on port ${PORT}: ${PIDS}"
  kill -TERM ${PIDS} || true
  sleep 2
  PIDS="$(lsof -ti tcp:${PORT} 2>/dev/null || true)"
  if [ -n "${PIDS}" ]; then
    echo "[preview] force killing stale processes on port ${PORT}: ${PIDS}"
    kill -KILL ${PIDS} || true
  fi
fi
echo "[preview] starting vite on port ${PORT}"
exec ./node_modules/.bin/vite   --host 0.0.0.0   --port "${PORT}"   --strictPort
EOF
RUN chmod +x /usr/local/bin/start-preview.sh
COPY <<EOF /workspace/supervisord.conf
[supervisord]
nodaemon=true
logfile=/workspace/supervisord.log
pidfile=/workspace/supervisord.pid

[unix_http_server]
file=/tmp/supervisor.sock

[rpcinterface:supervisor]
supervisor.rpcinterface_factory=supervisor.rpcinterface:make_main_rpcinterface

[supervisorctl]
serverurl=unix:///tmp/supervisor.sock

[program:pocketbase-bin]
command=/workspace/pocketbase-bin/pocketbase serve --http=0.0.0.0:7000
directory=/workspace/pocketbase-bin
autorestart=true
stdout_logfile=/workspace/pocketbase-bin/logs/stdout.log
stderr_logfile=/workspace/pocketbase-bin/logs/stderr.log

[program:rh_vc_cc]
command=python3 -m uvicorn server:app --host 0.0.0.0 --port 9000
directory=/workspace/rh_vc_cc
autorestart=true
environment=PATH="/root/.nvm/versions/node/v26.1.0/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
stdout_logfile=/workspace/rh_vc_cc/logs/stdout.log
stderr_logfile=/workspace/rh_vc_cc/logs/stderr.log

[program:app-dev-server]
command=/usr/local/bin/start-preview.sh
directory=/workspace/app
autostart=true
autorestart=true
startsecs=3
startretries=5
stopsignal=TERM
stopwaitsecs=10
stopasgroup=true
killasgroup=true
environment=PATH="/root/.nvm/versions/node/v26.1.0/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",PORT="8000"
stdout_logfile=/workspace/app/logs/stdout.log
stderr_logfile=/workspace/app/logs/stderr.log
EOF
WORKDIR /workspace/rh_vc_cc
CMD ["bash", "start.sh", "rel"]
