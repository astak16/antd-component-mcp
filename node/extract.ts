import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { format, join } from "node:path";
import {
  DOC_CLEANUP_EMPTY_LINE,
  DOC_FILE_NAME,
  EXTRACTED_COMPONENTS_CHANGELOG_PATH,
  EXTRACTED_COMPONENTS_DATA_PATH,
  EXTRACTED_COMPONENTS_LIST_PATH,
  EXTRACTED_DATA_DIR,
  EXTRACTED_METADATA_PATH,
} from "./constant";
import { existsSync } from "node:fs";
import { toPascalCase, writeJsonFile } from "./utils";
import { parseMDMatter } from "./utils/matter-parse";
import { extractExamples, extractSection, injectEmbedDoc, removeFrontmatter, removeSection } from "./utils/md-extract";

const processComponent: (componentPath: string, dirName: string) => Promise<ComponentData | null> = async (
  componentPath: string,
  dirName: string
) => {
  // console.log(componentPath, dirName);
  const indexMdPath = join(componentPath, "index.zh-CN.md");
  const demoPath = join(componentPath, "demo");
  if (!existsSync(indexMdPath)) {
    console.log(`⚠️ 跳过 ${dirName} - 官网不再展示当前组件`);
    return null;
  }
  const componentName = toPascalCase(dirName);
  console.log(`📝 正在处理 ${componentName}...`);
  const componentData: ComponentData = {
    name: componentName,
    dirName,
    documentation: "",
  };

  try {
    const documentation = await readFile(indexMdPath, "utf-8");
    const mdMatter = await parseMDMatter(indexMdPath);
    componentData.description = mdMatter?.description;
    componentData.validVersion = mdMatter?.tag ? `自 ${mdMatter.tag} 起支持` : undefined;

    const handleList = [
      removeFrontmatter,
      (doc: string) => removeSection(doc, "## Design Token"),
      (doc: string) => removeSection(doc, "## 主题变量"),
      (doc: string) => removeSection(doc, "## Semantic DOM"),
      (doc: string) => injectEmbedDoc(doc, componentPath),
    ];
    const handleDocResult = handleList.reduce((acc, handle) => handle(acc), documentation);
    componentData.whenToUse = extractSection(handleDocResult, "## 何时使用");
    componentData.exampleInfoList = extractExamples(handleDocResult);
    componentData.documentation = removeSection(handleDocResult, "\n## 代码演示").replace(DOC_CLEANUP_EMPTY_LINE, "\n");

    if (componentData.exampleInfoList && existsSync(demoPath)) {
      console.log(`  🔍 找到 ${componentData.exampleInfoList.length} 个示例`);
      for (const exampleInfo of componentData.exampleInfoList) {
        const examplePath = join(demoPath, exampleInfo.name);
        try {
          exampleInfo.description = await readFile(`${examplePath}.md`, "utf-8").then((content) =>
            removeSection(content, "\n## en-US")
              .replace(/## zh-CN/g, "")
              .replace(DOC_CLEANUP_EMPTY_LINE, "\n")
          );
        } catch (error) {
          console.error(`  ❌ 读取示例 ${exampleInfo.name} 时出错:`, (error as Error).message);
        }

        try {
          exampleInfo.code = (await readFile(`${examplePath}.tsx`, "utf-8")).replace(DOC_CLEANUP_EMPTY_LINE, "\n");
        } catch (error) {
          console.error(`  ❌ 读取示例 ${exampleInfo.name} 时出错:`, (error as Error).message);
        }
      }
      console.log(`  ✅ 已处理 ${componentData.exampleInfoList.length} 个示例`);
    }
  } catch (error) {
    throw Error(`\n  ❌ 处理 ${componentName} 时出错: ${(error as Error).message}`);
  }

  return componentData;
};

export const extractAllData = async (antdRepoAbsolutePath: string) => {
  await mkdir(EXTRACTED_DATA_DIR, { recursive: true });
  const componentsPath = join(antdRepoAbsolutePath, "components");
  const antdPackageJsonPath = join(antdRepoAbsolutePath, "package.json");
  const antdChangeLogPath = join(antdRepoAbsolutePath, ".dumi", "preset", "components-changelog-cn.json");
  if (!existsSync(componentsPath)) {
    throw Error(`❌ 错误：未找到 ${componentsPath} 目录，请传入正确的 Ant Design 目录`);
  }
  if (!existsSync(antdChangeLogPath)) {
    throw Error(
      `❌ 错误：未找到 ${antdChangeLogPath} 文件，请进入正确的 Ant Design 目录，并执行 npm run lint:changelog 命令`
    );
  }
  try {
    writeJsonFile(EXTRACTED_COMPONENTS_CHANGELOG_PATH, await readFile(antdChangeLogPath, "utf-8").then(JSON.parse));
  } catch (error: any) {
    throw Error(`\n  ❌ 写入 changelog 错误: ${error.message}, 使用内置的更新日志`);
  }
  const componentEntries = await readdir(componentsPath, { withFileTypes: true });

  const componentDirs = componentEntries.filter(
    (entry) =>
      entry.isDirectory() && ![".", "_"].includes(entry.name[0]) && !["locale", "style", "version"].includes(entry.name)
  );
  console.log(`🙈 共找到 ${componentDirs.length} 个潜在组件\n`);

  const componentDataMap: Record<string, ComponentData> = {};
  let processedCount = 0;
  for (const dir of componentDirs) {
    const componentData = await processComponent(join(componentsPath, dir.name), dir.name);
    if (componentData) {
      componentDataMap[componentData.name] = componentData;
      processedCount++;
    }
  }
  console.log(`✅ 成功处理了 ${processedCount} 个组件，共 ${componentDirs.length} 个`);

  const metaDataResult: MetaDataResult = {
    extractedAt: new Date().toLocaleString(),
    extractedCount: processedCount,
    componentCount: componentDirs.length,
    antdVersion: await readFile(antdPackageJsonPath, "utf-8").then((content) => JSON.parse(content).version),
  };

  const componentsIndex: ComponentIndex = Object.values(componentDataMap).map(
    ({ name, dirName, description, whenToUse, validVersion }) => ({
      name,
      dirName,
      description,
      whenToUse,
      validVersion,
    })
  );

  await writeJsonFile(EXTRACTED_COMPONENTS_LIST_PATH, componentsIndex);
  await writeJsonFile(EXTRACTED_METADATA_PATH, metaDataResult);
  await mkdir(EXTRACTED_COMPONENTS_DATA_PATH, { recursive: true });

  for (const componentData of Object.values(componentDataMap)) {
    const componentDir = join(EXTRACTED_COMPONENTS_DATA_PATH, componentData.name);
    await mkdir(componentDir, { recursive: true });
    await writeFile(join(componentDir, DOC_FILE_NAME), componentData.documentation);

    let examplesMarkdown = `## ${componentData.name} 组件示例\n`;
    componentData.exampleInfoList?.forEach((example) => {
      examplesMarkdown += `### ${example.title}\n${example.description}
\`\`\`tsx
${example.code}
\`\`\`
`;
    });
    await writeFile(join(componentDir, "examples.md"), examplesMarkdown);
  }
  console.log(`🎉 文档提取完成！数据已保存到 ${EXTRACTED_DATA_DIR}`);
};
