import { SoapTransport } from "./SoapTransport.js";
import { soapEnvelope } from "./xml.js";

export class ProjurisSoapClient {
  constructor(
    private readonly token: string,
    private readonly transport: SoapTransport
  ) {}

  call(endpoint: string, requestXml: string): Promise<Record<string, any>> {
    return this.transport.post(endpoint, soapEnvelope(this.token, requestXml));
  }
}
