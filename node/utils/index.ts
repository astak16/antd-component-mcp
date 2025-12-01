import { writeFile } from "node:fs/promises";

export const writeJsonFile = (filePath: string, data: any) => writeFile(filePath, JSON.stringify(data));

export const toPascalCase = (str: string) =>
  str
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");
