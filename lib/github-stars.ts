/**
 * The repo's GitHub star count for the landing page's GitHub button. Read from the public GitHub
 * API when the page renders and cached for an hour; any failure (offline build, rate limit) gives
 * no count, and the button stays plain.
 */

const REPO_API = "https://api.github.com/repos/borisj74/agentic-ds-kit";

/** Below this many stars the button shows no count: a small number reads as nobody uses the kit. */
export const STAR_THRESHOLD = 25;

export async function getGithubStars(): Promise<number | null> {
  try {
    const response = await fetch(REPO_API, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "nistha-docs" },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { stargazers_count?: unknown };
    return typeof data.stargazers_count === "number" ? data.stargazers_count : null;
  } catch {
    return null;
  }
}

/** The count as the button shows it (1,204), or null when it is missing or under the threshold. */
export function starCountLabel(stars: number | null): string | null {
  if (stars === null || stars < STAR_THRESHOLD) return null;
  return stars.toLocaleString("en");
}
