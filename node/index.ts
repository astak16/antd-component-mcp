import { resolve } from "path";
import { EXTRACTED_COMPONENTS_PATH } from "./constant";
import { extractAllData } from "./extract";
import { start as antDesignMcpServer } from "./server";

const [command, ...rest] = process.argv.slice(2);

const run = () => {
  if (!command) {
    antDesignMcpServer();
  } else if (command === "extract") {
    const [antdRepoArg] = rest;
    const antdRepoAbsolutePath = resolve(antdRepoArg ?? EXTRACTED_COMPONENTS_PATH);
    extractAllData(antdRepoAbsolutePath).catch((error) => {
      console.error("❌ 致命错误:", error.message);
      process.exit(1);
    });
  } else if (command === "version" || command === "-v") {
    const packageJson = require("./package.json");
    console.log(packageJson.version);
    return;
  }
};

run();
