import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { withAudit } from "./audit.js";
import { getFileContents, getRepository } from "./github-client.js";
import { parseAllowedRepositories } from "./policy.js";

function loadConfig() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    throw new Error("GITHUB_TOKEN is required. Provide a fine-grained token with read-only repository metadata and contents permissions.");
  }
  return {
    token,
    participantId: process.env.GATEWAY_PARTICIPANT_ID?.trim() || "unidentified",
    allowedRepositories: parseAllowedRepositories(process.env.GITHUB_ALLOWED_REPOSITORIES),
  };
}

const config = loadConfig();
const server = new McpServer({
  name: "github-mcp-gateway",
  version: "0.2.0",
});

server.tool(
  "github_get_repository",
  "Read metadata for one explicitly allowlisted GitHub repository. This tool cannot change repository settings or content.",
  {
    owner: z.string().min(1).max(100),
    repo: z.string().min(1).max(100),
  },
  async ({ owner, repo }) => {
    const fullName = `${owner}/${repo}`;
    const result = await withAudit(
      { participantId: config.participantId, operation: "github_get_repository", repository: fullName },
      () => getRepository(config, owner, repo),
    );
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  },
);

server.tool(
  "github_get_file_contents",
  "Read one file from an explicitly allowlisted GitHub repository. Files are limited to 256 KiB. No write operations are exposed.",
  {
    owner: z.string().min(1).max(100),
    repo: z.string().min(1).max(100),
    path: z.string().min(1).max(500),
    ref: z.string().max(255).optional(),
  },
  async ({ owner, repo, path, ref }) => {
    const fullName = `${owner}/${repo}`;
    const result = await withAudit(
      {
        participantId: config.participantId,
        operation: "github_get_file_contents",
        repository: fullName,
        resource: `${path}${ref ? `@${ref}` : ""}`,
      },
      () => getFileContents(config, owner, repo, path, ref),
    );
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
