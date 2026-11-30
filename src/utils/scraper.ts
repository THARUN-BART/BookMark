import * as cheerio from "cheerio";

export interface UrlMetadata {
  title?: string;
  description?: string;
  favicon?: string;
  previewImage?: string;
}


function resolveUrl(relativeOrAbsolute: string | undefined, baseUrl: string): string | undefined {
  if (!relativeOrAbsolute) return undefined;
  try {
    return new URL(relativeOrAbsolute.trim(), baseUrl).href;
  } catch {
    return undefined;
  }
}


export async function scrapeUrlMetadata(targetUrl: string): Promise<UrlMetadata> {
  try {
    const response = await fetch(targetUrl, {
      method: "GET",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; BookMarkBot/1.0)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) return {};

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return {};

    const html = await response.text();
    const $ = cheerio.load(html);

    const title =
      $('meta[property="og:title"]').attr("content")?.trim() ||
      $("title").first().text().trim() ||
      undefined;

    const description =
      $('meta[property="og:description"]').attr("content")?.trim() ||
      $('meta[name="description"]').attr("content")?.trim() ||
      undefined;

    const rawImage =
      $('meta[property="og:image"]').attr("content") ||
      $('meta[name="twitter:image"]').attr("content");
    const previewImage = resolveUrl(rawImage, targetUrl);

    const rawFavicon =
      $('link[rel="icon"]').attr("href") ||
      $('link[rel="shortcut icon"]').attr("href") ||
      $('link[rel="apple-touch-icon"]').attr("href") ||
      "/favicon.ico";
    const favicon = resolveUrl(rawFavicon, targetUrl);

    return { title, description, favicon, previewImage };
  } catch (error) {
    console.warn(`Metadata scrape skipped for ${targetUrl}:`, (error as Error).message);
    return {};
  }
}
