import { dirname, join, resolve } from "path";
import { fileURLToPath } from "url";

// 项目根目录
const ROOT_DIR = dirname(fileURLToPath(import.meta.url));

export const EXTRACTED_COMPONENTS_PATH = "./ant-design";

/** 提取的组件数据存储目录 */
export const EXTRACTED_DATA_DIR = resolve(ROOT_DIR, "componentData");
/** 提取的组件更新日志路径 */
export const EXTRACTED_COMPONENTS_CHANGELOG_PATH = join(EXTRACTED_DATA_DIR, "components-changelog.json");
export const DOC_CLEANUP_EMPTY_LINE = /\n+/g;
export const EXTRACTED_COMPONENTS_LIST_PATH = join(EXTRACTED_DATA_DIR, "components-index.json");
export const EXTRACTED_METADATA_PATH = join(EXTRACTED_DATA_DIR, "metadata.json");
export const EXTRACTED_COMPONENTS_DATA_PATH = join(EXTRACTED_DATA_DIR, "components");
export const DOC_FILE_NAME = "docs.md";
