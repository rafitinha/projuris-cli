export type Environment = 'HML' | 'PRD';

export interface AppConfig {
  environment: Environment;
  token: string;
  baseUrl: string;
  timeoutMs: number;
  pageSize: number;
  debug: boolean;
  soapAction?: string;
}

export function loadConfig(environment: Environment, env: NodeJS.ProcessEnv = process.env): AppConfig {
  const token = env[`PROJURIS_TOKEN_${environment}`]?.trim();
  const baseUrl = env[`PROJURIS_BASE_URL_${environment}`]?.trim();
  if (!token) throw new Error(`Variável PROJURIS_TOKEN_${environment} não definida.`);
  if (!baseUrl) throw new Error(`Variável PROJURIS_BASE_URL_${environment} não definida.`);
  const timeoutMs = Number(env.PROJURIS_TIMEOUT_MS ?? '30000');
  const pageSize = Number(env.PROJURIS_PAGE_SIZE ?? '50');
  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) throw new Error('PROJURIS_TIMEOUT_MS inválido.');
  if (!Number.isInteger(pageSize) || pageSize <= 0) throw new Error('PROJURIS_PAGE_SIZE inválido.');
  return {
    environment, token, baseUrl: baseUrl.replace(/\/$/, ''), timeoutMs, pageSize,
    debug: String(env.PROJURIS_DEBUG).toLowerCase() === 'true',
    soapAction: env.PROJURIS_SOAP_ACTION?.trim() || undefined
  };
}
