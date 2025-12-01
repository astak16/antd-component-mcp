import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * 移除 markdown 中的 YAML frontmatter
 *
 * @example
 * 去掉这块内容：
 * ---
 * title: 标题
 * description: 描述
 * ---
 *  */
export const removeFrontmatter = (content: string) => content.replace(/^---\s*[\s\S]*?---\s*/, "");

export const removeSection = (content: string, startMatch: string) => {
  const section = extractSection(content, startMatch);
  if (section) {
    return content.replace(section, "");
  }
  return content;
};

export const injectEmbedDoc = (content: string, path: string) => {
  if (!content.includes("<embed")) return content;
  return content.replace(/<embed src="(.*)"><\/embed>/g, (_, embedSrc) => {
    try {
      const embedPath = join(path, embedSrc);
      return readFileSync(embedPath, "utf-8");
    } catch (error) {
      throw Error(`❌ 读取embed文件失败: ${embedSrc}, ${(error as Error).message}`);
    }
  });
};

export const extractSection = (content: string, startMatch: string, endMatch = /\n## [^#]/) => {
  const startIndex = content.indexOf(startMatch);
  if (startIndex !== -1) {
    let startPos = startIndex + 1;
    let endPos = content.length;

    const nextHeadingMatch = content.slice(startPos).match(endMatch);
    if (nextHeadingMatch?.index && nextHeadingMatch.index >= 0) {
      endPos = startPos + nextHeadingMatch.index;
    }
    return content.slice(startIndex, endPos).trim();
  }
  return undefined;
};

export const extractExamples = (content: string) => {
  const codeRefs = [...content.matchAll(/<code src="\.\/demo\/([^"]+)\.tsx"(?:\s+[^>]*)?>(.*?)<\/code>/g)];
  if (codeRefs && codeRefs.length > 0) {
    return codeRefs
      .filter((match) => !match[1].startsWith("debug") && !match[1].startsWith("_"))
      .map(
        (match) =>
          ({ name: match[1], title: match[2]?.trim() || match[1], description: "", code: "" } as ExampleInfoList)
      );
  }
  return [];
};
