import "server-only";
export const base = process.env.API_URL || "http://127.0.0.1:5001";
export { site } from "./site";
// Render's free server sleeps when idle and can take about a minute to start.
// Live data waits for it behind the page's loading screen instead of failing.
const wakeDeadline = 50000;
const starting = (status: number) => [502, 503, 504].includes(status);
async function read(url: string, revalidate?: number) {
  // Reusable data has a last good copy or a built-in default, and the page
  // layout depends on it, so it never holds up the whole page.
  if (revalidate)
    return fetch(url, {
      next: { revalidate },
      signal: AbortSignal.timeout(5000),
    });
  const until = Date.now() + wakeDeadline;
  for (;;) {
    const left = until - Date.now();
    try {
      const response = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(Math.max(left, 1)),
      });
      if (!starting(response.status) || until - Date.now() < 2000)
        return response;
      await response.body?.cancel().catch(() => {});
    } catch (error) {
      if (until - Date.now() < 2000) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
}
export async function serverApi<T = any>(
  path: string,
  // Seconds a successful response may be reused. Once it expires the last good
  // copy is still served while a new one is fetched, so pages and the sitemap
  // survive a sleeping or unreachable API. Only pass this for public data.
  revalidate?: number,
): Promise<{ data: T | null; error: string | null; status?: number }> {
  try {
    const r = await read(base + "/api/v1" + path, revalidate);
    if (!r.ok) {
      const payload = await r.json().catch(() => null);
      return {
        data: null,
        status: r.status,
        error:
          r.status === 404
            ? "Listing unavailable"
            : r.status === 400 || r.status === 422
              ? payload?.error?.message ||
                "Some filters are invalid. Reset the filters and try again."
              : "Inventory is temporarily unavailable. Please try again.",
      };
    }
    return { data: await r.json(), error: null };
  } catch {
    return {
      data: null,
      error:
        "We could not connect to the inventory service. Please try again shortly.",
    };
  }
}
