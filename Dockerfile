FROM python:3.12-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    MPLBACKEND=Agg \
    JYOTISH_HOST=0.0.0.0 \
    MCP_HOST=0.0.0.0

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
    && useradd --system --uid 10001 jyotish

# The ephemeris is part of the image. The running service never downloads it.
# It comes before the engine and the data, so changing those does not
# download it again.
COPY scripts/fetch_ephemeris.py ./scripts/
RUN python scripts/fetch_ephemeris.py
COPY ephemeris.py kundli.py compatibility.py ashtakavarga.py saturn_cycles.py panchanga.py navamsha.py kp.py transits.py ./
COPY data ./data
COPY scripts ./scripts
COPY THIRD_PARTY_NOTICES.md ./
COPY jyotish_api ./jyotish_api
COPY mcp_servers ./mcp_servers

# The files stay owned by root, so the service cannot change its own code or data.
USER jyotish
EXPOSE 8741 8742 8743 8744 8745 8746 8747 8748 8749 8750 8751 8752
CMD ["python", "-m", "jyotish_api.serve_all"]
