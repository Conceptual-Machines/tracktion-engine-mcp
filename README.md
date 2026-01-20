# Tracktion Engine MCP

An MCP (Model Context Protocol) server that provides AI assistants with access to Tracktion Engine API documentation.

## Installation

```bash
npm install
npm run setup  # Clones Tracktion Engine and parses headers
npm run build
```

## Usage with Claude Code

Add to your Claude Code MCP settings:

```json
{
  "mcpServers": {
    "tracktion-engine": {
      "command": "node",
      "args": ["/path/to/tracktion-engine-mcp/dist/index.js"]
    }
  }
}
```

## Tools

### `search_te_classes`
Search for Tracktion Engine classes by name or description.

```
query: "track"
limit: 10
```

### `get_te_class_docs`
Get detailed documentation for a specific class.

```
className: "AudioTrack"
```

## Development

```bash
npm run dev          # Run with tsx (no build needed)
npm run parse-headers # Re-parse TE headers
npm run build        # Build for production
```

## Updating API Data

To update the API documentation after Tracktion Engine updates:

```bash
cd tracktion_engine && git pull
cd .. && npm run parse-headers
```

## License

MIT
