#!/usr/bin/env node
/**
 * MCP Apifox Import Server 入口文件
 */

import type { EnvConfig } from './types.js';
import { startServer } from './server.js';

/**
 * 从环境变量和命令行参数读取配置
 */
function loadConfig(): EnvConfig {
  const apiBaseUrl =
    process.env.APIFOX_API_BASE_URL || 'https://api.apifox.com';
  const apiVersion =
    process.env.APIFOX_API_VERSION || '2024-03-28';
  const accessToken = process.env.APIFOX_ACCESS_TOKEN || '';

  // 从命令行参数或环境变量获取 project-id
  let projectId = process.env.APIFOX_PROJECT_ID || '';
  const args = process.argv.slice(2);
  const projectIdIndex = args.indexOf('--project-id');
  if (projectIdIndex !== -1 && args[projectIdIndex + 1]) {
    projectId = args[projectIdIndex + 1];
  }

  if (!accessToken) {
    console.error(
      '错误: 未设置 APIFOX_ACCESS_TOKEN 环境变量'
    );
    console.error('使用方法:');
    console.error('  npx apifox-import-mcp');
    console.error('  npx apifox-import-mcp --project-id <project-id>');
    console.error('');
    console.error('环境变量:');
    console.error('  APIFOX_ACCESS_TOKEN (必需)');
    console.error('  APIFOX_PROJECT_ID (可选，也可通过 --project-id 参数指定)');
    console.error('  APIFOX_API_BASE_URL (可选，默认: https://api.apifox.com)');
    process.exit(1);
  }

  if (!projectId) {
    console.error(
      '错误: 未设置 APIFOX_PROJECT_ID 环境变量或 --project-id 参数'
    );
    console.error('使用方法:');
    console.error('  npx apifox-import-mcp --project-id <project-id>');
    console.error('');
    console.error('或设置环境变量:');
    console.error('  export APIFOX_PROJECT_ID=<project-id>');
    process.exit(1);
  }

  return {
    APIFOX_API_BASE_URL: apiBaseUrl,
    APIFOX_API_VERSION: apiVersion,
    APIFOX_ACCESS_TOKEN: accessToken,
    APIFOX_PROJECT_ID: projectId,
  };
}

/**
 * 主函数
 */
async function main(): Promise<void> {
  const config = loadConfig();
  await startServer(config);
}

// 启动服务器
main().catch((error) => {
  console.error('服务器启动失败:', error);
  process.exit(1);
});

// 导出供测试使用
export { loadConfig, startServer };
export type { EnvConfig } from './types.js';
