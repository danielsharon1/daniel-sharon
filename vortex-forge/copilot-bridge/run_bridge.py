"""Entry point for the packaged MCP bridge executable (PyInstaller)."""
from forge_mcp import mcp

if __name__ == "__main__":
    mcp.run()
