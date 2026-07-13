import { Environment, loadConfig } from "./config/config.js";
import { ProjurisPermissionRepository } from "./repositories/ProjurisPermissionRepository.js";
import { ProjurisRequestTypeRepository } from "./repositories/ProjurisRequestTypeRepository.js";
import { PermissionCloneService } from "./services/PermissionCloneService.js";
import { ProjurisSoapClient } from "./soap/ProjurisSoapClient.js";
import { SoapTransport } from "./soap/SoapTransport.js";

export function createServices(environment: Environment) {
  const config = loadConfig(environment);
  const transport = new SoapTransport({
    timeoutMs: config.timeoutMs,
    debug: config.debug,
    soapAction: config.soapAction,
  });
  const client = new ProjurisSoapClient(config.token, transport);
  const permissions = new ProjurisPermissionRepository(
    client,
    config.baseUrl,
    config.pageSize
  );
  const requestTypes = new ProjurisRequestTypeRepository(
    client,
    config.baseUrl
  );
  return {
    config,
    permissions,
    requestTypes,
    cloneService: new PermissionCloneService(permissions, requestTypes),
  };
}
