/**
 * MCP 服务器实现
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import type { EnvConfig } from './types.js';
import { ApifoxClient } from './apifox-client.js';

/**
 * 创建 MCP 服务器
 */
export function createServer(config: EnvConfig): Server {
  // 创建 Apifox 客户端实例
  const apifoxClient = new ApifoxClient(config);

  // 创建 MCP 服务器
  const server = new Server(
    {
      name: 'mcp-apifox-import',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // 注册工具列表处理程序
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: [
        {
          name: 'import-openapi',
          description:
            '将 OpenAPI 3 或 Swagger 2 格式的数据导入到 Apifox 项目。支持字符串（JSON/YAML）或 URL 两种方式。',
          inputSchema: {
            type: 'object',
            properties: {
              input: {
                type: 'string',
                description:
                    'OpenAPI 数据字符串（JSON 或 YAML 格式）'
              },
              options: {
                type: 'object',
                description: '导入配置选项',
                properties: {
                  targetEndpointFolderId: {
                    type: 'number',
                    description: '目标接口目录 ID（未指定则使用 Root 目录）',
                  },
                  targetSchemaFolderId: {
                    type: 'number',
                    description: '目标数据模型目录 ID（未指定则使用 Root 目录）',
                  },
                  endpointOverwriteBehavior: {
                    type: 'string',
                    enum: [
                      'OVERWRITE_EXISTING',
                      'AUTO_MERGE',
                      'KEEP_EXISTING',
                      'CREATE_NEW',
                    ],
                    description: '接口覆盖行为',
                  },
                  schemaOverwriteBehavior: {
                    type: 'string',
                    enum: [
                      'OVERWRITE_EXISTING',
                      'AUTO_MERGE',
                      'KEEP_EXISTING',
                      'CREATE_NEW',
                    ],
                    description: '数据模型覆盖行为',
                  },
                  updateFolderOfChangedEndpoint: {
                    type: 'boolean',
                    description: '是否更新接口目录',
                  },
                  prependBasePath: {
                    type: 'boolean',
                    description: '是否添加基础路径',
                  },
                  targetBranchId: {
                    type: 'number',
                    description: '目标分支 ID',
                  },
                  moduleId: {
                    type: 'number',
                    description: '目标模块 ID',
                  },
                },
              },
            },
            required: ['input'],
          },
        },
      ],
    };
  });

  // 注册工具调用处理程序
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    if (name === 'import-openapi') {
      return await handleImportOpenAPI(apifoxClient, config, args);
    }

    return {
      content: [
        {
          type: 'text',
          text: `未知的工具: ${name}`,
        },
      ],
      isError: true,
    };
  });

  return server;
}

/**
 * 处理 import-openapi 工具调用
 */
async function handleImportOpenAPI(
  client: ApifoxClient,
  config: EnvConfig,
  args: unknown
) {
  // 参数验证
  const schema = z.object({
    input: z.union([
      z.string().min(1, '输入数据不能为空'),
      z.object({
        url: z.string().url('URL 格式不正确'),
        basicAuth: z
          .object({
            username: z.string(),
            password: z.string(),
          })
          .optional(),
      }),
    ]),
    options: z
      .object({
        targetEndpointFolderId: z.number().optional(),
        targetSchemaFolderId: z.number().optional(),
        endpointOverwriteBehavior: z
          .enum([
            'OVERWRITE_EXISTING',
            'AUTO_MERGE',
            'KEEP_EXISTING',
            'CREATE_NEW',
          ])
          .optional(),
        schemaOverwriteBehavior: z
          .enum([
            'OVERWRITE_EXISTING',
            'AUTO_MERGE',
            'KEEP_EXISTING',
            'CREATE_NEW',
          ])
          .optional(),
        updateFolderOfChangedEndpoint: z.boolean().optional(),
        prependBasePath: z.boolean().optional(),
        targetBranchId: z.number().optional(),
        moduleId: z.number().optional(),
      })
      .optional(),
  });

  const validationResult = schema.safeParse(args);

  if (!validationResult.success) {
    const errors = validationResult.error.errors
      .map((e) => `${e.path.join('.')}: ${e.message}`)
      .join('\n');
    return {
      content: [
        {
          type: 'text',
          text: `参数验证失败:\n${errors}`,
        },
      ],
      isError: true,
    };
  }

  const { input, options } = validationResult.data;
  const projectId = config.APIFOX_PROJECT_ID;

  try {
    // 调用 Apifox API
    const response = await client.importOpenAPI(projectId, {
      input,
      options,
    });

    // 格式化结果
    const formattedResult = ApifoxClient.formatImportResult(response);

    return {
      content: [
        {
          type: 'text',
          text: formattedResult,
        },
      ],
      isError: false,
    };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : '未知错误';

    return {
      content: [
        {
          type: 'text',
          text: `导入失败: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
}

/**
 * 启动服务器
 */
export async function startServer(config: EnvConfig): Promise<void> {
  const server = createServer(config);

  const transport = new StdioServerTransport();
  await server.connect(transport);

  // 优雅关闭
  process.on('SIGINT', async () => {
    await server.close();
    process.exit(0);
  });
}
