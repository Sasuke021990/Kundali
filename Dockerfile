FROM python:3.12-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    MPLBACKEND=Agg

WORKDIR /app

COPY requirements.txt .
RUN apt-get update \
    && apt-get install -y --no-install-recommends gcc g++ \
    && pip install --no-cache-dir --prefer-binary \
       --extra-index-url https://abetlen.github.io/llama-cpp-python/whl/cpu \
       -r requirements.txt \
    && apt-get purge -y gcc g++ \
    && apt-get autoremove -y \
    && rm -rf /var/lib/apt/lists/*

COPY kundli.py compatibility.py ashtakavarga.py saturn_cycles.py panchanga.py navamsha.py .
COPY data ./data
COPY jyotish_api ./jyotish_api
COPY ai_sidecar ./ai_sidecar
COPY mcp_servers ./mcp_servers

EXPOSE 8741 8742 8743 8744 8745 8746 8747 8748 8749 8750
CMD ["python", "-m", "jyotish_api.serve_all"]
