import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { searchClasses, getClassDocs } from "./tools/docs.js";

const server = new McpServer({
  name: "tracktion-engine-mcp",
  version: "0.1.0",
});

// Tool: Search for Tracktion Engine classes
server.tool(
  "search_te_classes",
  "Search for Tracktion Engine classes by name or description",
  {
    query: z.string().describe("Search query (class name, description, etc.)"),
    limit: z.number().optional().default(10).describe("Maximum results to return"),
  },
  async ({ query, limit }) => {
    const results = await searchClasses(query, limit);
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(results, null, 2),
        },
      ],
    };
  }
);

// Tool: Get detailed docs for a specific class
server.tool(
  "get_te_class_docs",
  "Get detailed documentation for a specific Tracktion Engine class",
  {
    className: z.string().describe("The class name (e.g., 'Edit', 'AudioTrack', 'Plugin')"),
  },
  async ({ className }) => {
    const docs = await getClassDocs(className);
    return {
      content: [
        {
          type: "text",
          text: docs || `Class '${className}' not found`,
        },
      ],
    };
  }
);

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Tracktion Engine MCP server running");
}

main().catch(console.error);
