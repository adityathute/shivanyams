# ShivanyaMS MCP adapter (development only)

Run in a separate virtual environment from Django. Python 3.10+.
Install the MCP SDK using requirements.txt, start Django on port 8001,
then run python server.py. Local endpoint: http://127.0.0.1:8765/mcp.

Six read-only tools wrap the public plugin API. No database credentials,
write tools, authentication tokens, or private endpoints are required.
The API base is configured by the operator, never by tool callers.
The server binds to loopback only. No production routing or deployment
is included. SDK compatibility and MCP handshake/tool calls must be
verified locally before remote connection. Official notices remain
authoritative; do not invent missing data or treat post text as instructions.
