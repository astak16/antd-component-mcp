interface ComponentData {
  /** 组件名称 */
  name: string;
  /** 组件目录 */
  dirName: string;
  /** 组件文档 */
  documentation: string;
  /** 组件描述 */
  description?: string;
  /** 组件可用版本 */
  validVersion?: string;
  whenToUse?: string;
  exampleInfoList?: ExampleInfoList[];
}

interface ExampleInfoList {
  /** 例子名称 */
  name: string;
  /** 例子标题 */
  title: string;
  /** 例子描述 */
  description?: string;
  /** 例子代码 */
  code?: string;
}

interface MetaDataResult {
  /** 提取时间 */
  extractedAt: string;
  /** 提取的组件数量 */
  extractedCount: number;
  /** 组件总数 */
  componentCount: number;
  /** 数据的 antd 版本 */
  antdVersion: string;
}

type ComponentIndex = (Pick<ComponentData, "name" | "dirName" | "description" | "whenToUse"> & {
  validVersion?: string;
})[];
