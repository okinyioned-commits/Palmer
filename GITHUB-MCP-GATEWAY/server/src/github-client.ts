import {
  assertRepositoryAllowed,
  validateFilePath,
  validateRef,
  type PolicyError,
} from "./policy.js";

const API_BASE = "https://api.github.com";
const MAX_FILE_BYTES = 256 * 1024;

export interface GatewayConfig {
  token: string;
  allowedRepositories: Set<string>;
}

export interface RepositorySummary {
  full_name: string;
  private: boolean;
  default_branch: string;
  html_url: string;
}

export interface FileResult {
  repository: string;
  path: string;
  ref: string;
  size: number;
  content: string;
}

export class GitHubApiError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "GitHubApiError";
  }
}

function encodePath(path: string): string {
  return path.split("/").map(encodeURIComponent).join("/");
}

async function githubGet<T>(config: GatewayConfig, url: string): Promise<T> {
  const response = await fetch(url, {
    method: "GET",
    redirect: "error",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${config.token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "github-mcp-gateway/0.4.0",
    },
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    // Never include response bodies or request headers: they may contain sensitive data.
    throw new GitHubApiError(`GitHub API request failed (HTTP ${response.status}).`, response.status);
  }

  return (await response.json()) as T;
}

export async function getRepository(
  config: GatewayConfig,
  owner: string,
  repo: string,
): Promise<RepositorySummary> {
  assertRepositoryAllowed(owner, repo, config.allowedRepositories);
  return githubGet<RepositorySummary>(
    config,
    `${API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
  );
}

export async function getFileContents(
  config: GatewayConfig,
  owner: string,
  repo: string,
  pathInput: string,
  refInput?: string,
): Promise<FileResult> {
  assertRepositoryAllowed(owner, repo, config.allowedRepositories);
  const path = validateFilePath(pathInput);
  const ref = validateRef(refInput);

  const url = new URL(
    `${API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodePath(path)}`,
  );
  if (ref) url.searchParams.set("ref", ref);

  const result = await githubGet<{
    type?: string;
    encoding?: string;
    size?: number;
    content?: string;
    path?: string;
  }>(config, url.toString());

  if (result.type !== "file" || result.encoding !== "base64" || typeof result.content !== "string") {
    throw new GitHubApiError("The requested path is not a supported file.");
  }
  if ((result.size ?? 0) > MAX_FILE_BYTES) {
    throw new GitHubApiError(`File exceeds the ${MAX_FILE_BYTES}-byte gateway limit.`);
  }

  const content = Buffer.from(result.content.replace(/\s/g, ""), "base64").toString("utf8");
  if (Buffer.byteLength(content, "utf8") > MAX_FILE_BYTES) {
    throw new GitHubApiError(`Decoded file exceeds the ${MAX_FILE_BYTES}-byte gateway limit.`);
  }

  return {
    repository: `${owner}/${repo}`,
    path: result.path ?? path,
    ref: ref ?? "default-branch",
    size: Buffer.byteLength(content, "utf8"),
    content,
  };
}
