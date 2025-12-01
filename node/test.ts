import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

(async () => {
  const transport = new StdioClientTransport({
    command: "tsx",
    args: ["index.ts"],
  });

  const client = new Client({
    name: "antd-components-client",
    version: "1.0.0",
  });

  console.log("正在连接 MCP 服务器...");
  await client.connect(transport);
  console.log("成功连接到 MCP 服务器!");

  const components = await client.callTool({
    name: "list-components",
    arguments: {},
  });
  Array.isArray(components.content) && console.log(components.content[0].text);
})();
