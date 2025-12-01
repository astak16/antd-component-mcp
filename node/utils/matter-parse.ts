import { read } from "to-vfile";
import { matter } from "vfile-matter";

interface AntdMdMatter {
  category: string;
  title: string;
  subtitle: string;
  description: string;
  cover: string;
  coverDark: string;
  demo?: { cols: number };
  group?: { title: string; order: number } | string;
  tag?: string;
}

export const parseMDMatter = async (filePath: string) => {
  try {
    const file = await read(filePath);
    matter(file);
    return file.data.matter as AntdMdMatter;
  } catch (error) {
    return null;
  }
};
