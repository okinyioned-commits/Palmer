export class PolicyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PolicyError";
  }
}

export function parseAllowedRepositories(value: string | undefined): Set<string> {
  const entries = (value ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  for (const entry of entries) {
    if (!/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/.test(entry)) {
      throw new PolicyError(`Invalid repository allowlist entry: ${entry}`);
    }
  }

  return new Set(entries);
}

export function assertRepositoryAllowed(
  owner: string,
  repo: string,
  allowed: Set<string>,
): void {
  const fullName = `${owner}/${repo}`.toLowerCase();
  if (!allowed.has(fullName)) {
    throw new PolicyError(`Repository is not authorized: ${fullName}`);
  }
}

export function validateFilePath(path: string): string {
  const normalized = path.trim();
  if (
    normalized.length === 0 ||
    normalized.startsWith("/") ||
    normalized.includes("\\") ||
    normalized.split("/").some((segment) => segment === "" || segment === "." || segment === "..") ||
    normalized.includes("\0")
  ) {
    throw new PolicyError("File path is invalid.");
  }
  return normalized;
}

export function validateRef(ref: string | undefined): string | undefined {
  if (ref === undefined) return undefined;
  const normalized = ref.trim();
  if (
    normalized.length === 0 ||
    normalized.length > 255 ||
    normalized.startsWith("-") ||
    normalized.includes("..") ||
    /[\s~^:?*\[\\]/.test(normalized)
  ) {
    throw new PolicyError("Git reference is invalid.");
  }
  return normalized;
}
