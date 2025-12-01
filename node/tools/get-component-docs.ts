import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getComponentDocumentation } from "../shared/components";
import * as z from "zod/v4";

export const registerComponentDocs = (server: McpServer) => {
  server.registerTool(
    "get-component-docs",
    {
      description: `获取 Ant Design 特定组件的详细文档
适用场景：
1. 用户询问如何使用特定组件
2. 用户需要查看该组件的 api 属性`,
      inputSchema: z.object({ componentName: z.string() }),
    },
    async ({ componentName }) => {
      const documentation = await getComponentDocumentation(componentName);
      return {
        content: [
          {
            type: "text",
            text: `${componentName} 组件的文档：
        ${documentation}
        如有版本说明需要提醒用户需要使用某个版本及以上的版本
        `,
          },
        ],
      };
    }
  );
};
