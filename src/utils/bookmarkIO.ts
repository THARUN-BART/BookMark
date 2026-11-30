import * as cheerio from "cheerio";

export interface ExportableBookmark {
  title: string;
  url: string;
  description?: string | null;
  isFavorite: boolean;
  createdAt: Date;
  folder?: { name: string } | null;
  tags?: { name: string }[];
}

export interface ImportedBookmarkItem {
  url: string;
  title: string;
  description?: string;
}

function escapeCsv(value: string | null | undefined): string {
  const str = value ?? "";
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isValidHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * 📄 Converts bookmarks into CSV format
 */
export function bookmarksToCsv(bookmarks: ExportableBookmark[]): string {
  const header = "title,url,description,folder,tags,isFavorite,createdAt";
  const rows = bookmarks.map((b) => {
    const tags = b.tags?.map((t) => t.name).join(";") || "";
    return [
      escapeCsv(b.title),
      escapeCsv(b.url),
      escapeCsv(b.description),
      escapeCsv(b.folder?.name || ""),
      escapeCsv(tags),
      b.isFavorite ? "true" : "false",
      b.createdAt.toISOString(),
    ].join(",");
  });

  return [header, ...rows].join("\n");
}

/**
 * 🌐 Converts bookmarks into standard Netscape Bookmark HTML (Chrome/Firefox/Safari compatible)
 */
export function bookmarksToHtml(bookmarks: ExportableBookmark[]): string {
  const links = bookmarks
    .map((b) => {
      const addDate = Math.floor(b.createdAt.getTime() / 1000);
      return `    <DT><A HREF="${escapeHtml(b.url)}" ADD_DATE="${addDate}">${escapeHtml(b.title)}</A>`;
    })
    .join("\n");

  return `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<!-- This is an automatically generated file. -->
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
${links}
</DL><p>`;
}

/**
 * 📥 Parses Chrome/Firefox/Safari exported HTML bookmark files
 */
export function parseHtmlBookmarks(html: string): ImportedBookmarkItem[] {
  const $ = cheerio.load(html);
  const items: ImportedBookmarkItem[] = [];

  $("a").each((_, el) => {
    const href = $(el).attr("href")?.trim();
    if (!href || !isValidHttpUrl(href)) return;

    const title = $(el).text().trim() || new URL(href).hostname;
    items.push({ url: href, title });
  });

  return items;
}

/**
 * 📥 Parses CSV bookmark files (expects at least a "url" column, optional "title" & "description")
 */
export function parseCsvBookmarks(csv: string): ImportedBookmarkItem[] {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const splitCsvRow = (row: string): string[] => {
    const cols: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '"' && inQuotes && row[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        cols.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    cols.push(current.trim());
    return cols;
  };

  const headers = splitCsvRow(lines[0]!).map((h) => h.toLowerCase());
  const urlIdx = headers.indexOf("url");
  if (urlIdx === -1) return [];

  const titleIdx = headers.indexOf("title");
  const descIdx = headers.indexOf("description");

  const items: ImportedBookmarkItem[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvRow(lines[i]!);
    const url = cols[urlIdx]?.trim();
    if (!url || !isValidHttpUrl(url)) continue;

    const title = (titleIdx !== -1 && cols[titleIdx]?.trim()) || new URL(url).hostname;
    const description = descIdx !== -1 ? cols[descIdx]?.trim() || undefined : undefined;
    items.push({ url, title, description });
  }

  return items;
}
