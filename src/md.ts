import { marked } from "marked";

marked.use({ gfm: true, breaks: false });

/** Markdown from our own content files (trusted). */
export function md(src: string): string {
  return marked.parse(src, { async: false }) as string;
}
