/**
 * Apifox API 客户端
 */

import {
  EnvConfig,
  ImportRequest,
  ImportResponse,
  ImportError,
} from './types.js';

export class ApifoxClient {
  private baseUrl: string;
  private apiVersion: string;
  private accessToken: string;

  constructor(config: EnvConfig) {
    this.baseUrl = config.APIFOX_API_BASE_URL;
    this.apiVersion = config.APIFOX_API_VERSION;
    this.accessToken = config.APIFOX_ACCESS_TOKEN;
  }

  /**
   * 创建带有认证的请求头
   */
  private getHeaders(): Record<string, string> {
    return {
      'X-Apifox-Api-Version': this.apiVersion,
      'Authorization': `Bearer ${this.accessToken}`,
      'Content-Type': 'application/json',
    };
  }

  /**
   * 执行 HTTP POST 请求（带详细错误处理）
   */
  private async post<T>(url: string, body: any): Promise<T> {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        let errorText = '';
        try {
          errorText = await response.text();
          // 尝试解析 JSON 错误响应
          const errorJson = JSON.parse(errorText);
          if (errorJson.message) {
            errorText = errorJson.message;
          }
        } catch {
          // 如果不是 JSON，使用原始文本
        }
        throw new Error(
          `API request failed with status ${response.status}: ${errorText}`
        );
      }

      const json = await response.json();
      return json as T;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Failed to call Apifox API: ${error.message}`);
      }
      throw new Error('Unknown error occurred while calling Apifox API');
    }
  }

  /**
   * 导入 OpenAPI 数据到 Apifox
   * @param projectId Apifox 项目 ID
   * @param request 导入请求体
   * @returns 导入结果
   */
  async importOpenAPI(
    projectId: string,
    request: ImportRequest
  ): Promise<ImportResponse> {
    const url = `${this.baseUrl}/v1/projects/${projectId}/import-openapi`;

    try {
      const response = await this.post<ImportResponse>(url, request);
      return response;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Failed to import OpenAPI: ${error.message}`);
      }
      throw new Error('Unknown error occurred while importing OpenAPI');
    }
  }

  /**
   * 格式化错误信息
   */
  static formatErrors(errors: ImportError[]): string {
    if (errors.length === 0) {
      return '无错误';
    }

    return errors
      .map((error, index) => `${index + 1}. [${error.code}] ${error.message}`)
      .join('\n');
  }

  /**
   * 格式化导入结果为易读的文本
   */
  static formatImportResult(
    response: ImportResponse | any
  ): string {
    const result: string[] = [];
    result.push('=== 导入结果 ===\n');

    // 检查响应结构
    if (!response.data) {
      result.push('❌ 响应数据格式错误');
      result.push(`响应内容: ${JSON.stringify(response, null, 2)}`);
      return result.join('\n');
    }

    const { counters, errors } = response.data;

    // 如果缺少 counters 或 errors，显示错误
    if (!counters) {
      result.push('❌ 响应缺少 counters 字段');
      result.push(`响应内容: ${JSON.stringify(response, null, 2)}`);
      return result.join('\n');
    }

    // 接口统计
    result.push('📋 接口:');
    result.push(`  新增: ${counters.endpointCreated || 0}`);
    result.push(`  更新: ${counters.endpointUpdated || 0}`);
    result.push(`  忽略: ${counters.endpointIgnored || 0}`);
    result.push(`  失败: ${counters.endpointFailed || 0}`);

    // 数据模型统计
    result.push('\n📊 数据模型:');
    result.push(`  新增: ${counters.schemaCreated || 0}`);
    result.push(`  更新: ${counters.schemaUpdated || 0}`);
    result.push(`  忽略: ${counters.schemaIgnored || 0}`);
    result.push(`  失败: ${counters.schemaFailed || 0}`);

    // 目录统计
    result.push('\n📁 接口目录:');
    result.push(`  新增: ${counters.endpointFolderCreated || 0}`);
    result.push(`  更新: ${counters.endpointFolderUpdated || 0}`);
    result.push(`  忽略: ${counters.endpointFolderIgnored || 0}`);
    result.push(`  失败: ${counters.endpointFolderFailed || 0}`);

    result.push('\n📂 数据模型目录:');
    result.push(`  新增: ${counters.schemaFolderCreated || 0}`);
    result.push(`  更新: ${counters.schemaFolderUpdated || 0}`);
    result.push(`  忽略: ${counters.schemaFolderIgnored || 0}`);
    result.push(`  失败: ${counters.schemaFolderFailed || 0}`);

    // 错误信息
    if (errors && errors.length > 0) {
      result.push('\n❌ 错误信息:');
      result.push(this.formatErrors(errors));
    } else {
      result.push('\n✅ 导入成功，无错误');
    }

    return result.join('\n');
  }
}
