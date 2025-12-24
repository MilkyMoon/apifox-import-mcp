/**
 * Apifox Import API 类型定义
 */

// 导入选项覆盖行为
export type OverwriteBehavior =
  | 'OVERWRITE_EXISTING'
  | 'AUTO_MERGE'
  | 'KEEP_EXISTING'
  | 'CREATE_NEW';

// 基本认证配置
export interface BasicAuth {
  username: string;
  password: string;
}

// URL 方式的输入
export interface UrlInput {
  url: string;
  basicAuth?: BasicAuth;
}

// OpenAPI 输入类型（字符串或 URL 对象）
export type OpenAPIInput = string | UrlInput;

// 导入选项
export interface ImportOptions {
  targetEndpointFolderId?: number;
  targetSchemaFolderId?: number;
  endpointOverwriteBehavior?: OverwriteBehavior;
  schemaOverwriteBehavior?: OverwriteBehavior;
  updateFolderOfChangedEndpoint?: boolean;
  prependBasePath?: boolean;
  targetBranchId?: number;
  moduleId?: number;
}

// 导入请求体
export interface ImportRequest {
  input: OpenAPIInput;
  options?: ImportOptions;
}

// 计数器
export interface Counters {
  endpointCreated: number;
  endpointUpdated: number;
  endpointFailed: number;
  endpointIgnored: number;
  schemaCreated: number;
  schemaUpdated: number;
  schemaFailed: number;
  schemaIgnored: number;
  endpointFolderCreated: number;
  endpointFolderUpdated: number;
  endpointFolderFailed: number;
  endpointFolderIgnored: number;
  schemaFolderCreated: number;
  schemaFolderUpdated: number;
  schemaFolderFailed: number;
  schemaFolderIgnored: number;
}

// 错误信息
export interface ImportError {
  message: string;
  code: string;
}

// 导入响应数据
export interface ImportResponseData {
  counters: Counters;
  errors: ImportError[];
}

// 导入 API 响应
export interface ImportResponse {
  data: ImportResponseData;
}

// 环境配置
export interface EnvConfig {
  APIFOX_API_BASE_URL: string;
  APIFOX_API_VERSION: string;
  APIFOX_ACCESS_TOKEN: string;
  APIFOX_PROJECT_ID: string;
}

// MCP 工具参数 - 导入 OpenAPI
export interface ImportOpenAPIToolArgs {
  input: OpenAPIInput;
  options?: ImportOptions;
}

// 格式化计数器显示
export interface FormattedCounters {
  label: string;
  created: number;
  updated: number;
  failed: number;
  ignored: number;
}
