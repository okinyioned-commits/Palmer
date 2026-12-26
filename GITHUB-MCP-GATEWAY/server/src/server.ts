import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { withAudit, type AuditRecord } from "./audit.js";
import { createFileAuditWriter } from "./audit-store.js";
import { getFileContents, getRepository } from "./github-client.js";
import { assertParticipantAuthorized } from "./participants.js";
import { parseAllowedRepositories } from "./policy.js";

function loadConfig() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    throw new Error("GITHUB_TOKEN is required. Provide a fine-grained token with read-only repository metadata and contents permissions.");
  }
  return {
    token,
    // This is a local operator-configured registry key, not authenticated caller identity.
    participantId: process.env.GATEWAY_PARTICIPANT_ID?.trim() || "unidentified",
    allowedRepositories: parseAllowedRepositories(process.env.GITHUB_ALLOWED_REPOSITORIES),
    auditLogPath: process.env.GATEWAY_AUDIT_LOG_PATH?.trim() || undefined,
  };
}

const config = loadConfig();
const fileAuditWriter = config.auditLogPath
  ? createFileAuditWriter(config.auditLogPath)
  : undefined;

function writeAuditRecord(record: AuditRecord): void {
  // If persistent file audit is configured, a failed write prevents the tool
  // from returning a result that would otherwise be unaudited.
  fileAuditWriter?.write(record);
  // stderr remains separate from stdout, which carries the MCP stdio protocol.
  process.stderr.write(`${JSON.stringify(record)}\n`);
}

process.once("exit", () => {
  try {
    fileAuditWriter?.close();
  } catch {
    // Each event is fsynced before its MCP response is returned.
  }
});

const server = new McpServer({
  name: "github-mcp-gateway",
  version: "0.4.0",
});

server.tool(
  "github_get_repository",
  "Read metadata only when both the participant registry and exact repository allowlist authorize the request.",
  {
    owner: z.string().min(1).max(100),
    repo: z.string().min(1).max(100),
  },
  async ({ owner, repo }) => {
    const fullName = `${owner}/${repo}`;
    const result = await withAudit(
      { participantId: config.participantId, operation: "github_get_repository", repository: fullName },
      async () => {
        assertParticipantAuthorized(config.participantId, fullName, "github_get_repository");
        return getRepository(config, owner, repo);
      },
      writeAuditRecord,
    );
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  },
);

server.tool(
  "github_get_file_contents",
  "Read a bounded file only when both the participant registry and exact repository allowlist authorize the request.",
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
      async () => {
        assertParticipantAuthorized(config.participantId, fullName, "github_get_file_contents");
        return getFileContents(config, owner, repo, path, ref);
      },
      writeAuditRecord,
    );
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
