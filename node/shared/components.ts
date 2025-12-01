import { readFile } from "node:fs/promises";
import { DOC_FILE_NAME, EXTRACTED_COMPONENTS_DATA_PATH, EXTRACTED_COMPONENTS_LIST_PATH } from "../constant";
import { Cache } from "../utils/cache";
import { join } from "node:path";
import { existsSync } from "node:fs";

interface CacheData {
  componentsList: ComponentData[];
  // componentsChangelog: Record<string, ComponentChangelogItem[]>;
  componentsDoc: Record<string, string>;
  // componentApi: Record<string, string>;
  // componentExample: Record<string, string>;
}

const componentCache = new Cache<CacheData>();

export const loadComponentsList = async () => {
  const cacheComponentList = componentCache.get("componentsList");
  if (cacheComponentList) return cacheComponentList;

  const componentList = await readFile(EXTRACTED_COMPONENTS_LIST_PATH, "utf-8");
  const componentListJson = JSON.parse(componentList) as ComponentData[];
  componentCache.set("componentsList", componentListJson);
  return componentListJson;
};

const findComponentByName = async (name: string) => {
  const components = await loadComponentsList();
  return components.find((component) => component.name.toLocaleLowerCase() === name.toLocaleLowerCase());
};

export const getComponentDocumentation = async (componentName: string) => {
  const component = await findComponentByName(componentName);
  if (!component) return ` "${componentName}" 组件文档不存在`;

  const docPath = join(EXTRACTED_COMPONENTS_DATA_PATH, component.dirName, DOC_FILE_NAME);
  console.log("docPath", docPath);
  const cacheComponentDoc = componentCache.get("componentsDoc") || {};
  if (cacheComponentDoc?.[component.name]) return cacheComponentDoc[component.name];

  if (existsSync(docPath)) {
    const docResult = await readFile(docPath, "utf-8");
    cacheComponentDoc[component.name] = docResult;
    componentCache.set("componentsDoc", cacheComponentDoc);
    return docResult;
  }

  return ` "${componentName}" 组件文档不存在`;
};
