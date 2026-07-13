import { XMLParser } from "fast-xml-parser";
import {
  SoapFaultError,
  SoapParseError,
  SoapTransportError,
} from "./errors.js";
import { maskSoapToken } from "./xml.js";

export interface SoapTransportOptions {
  timeoutMs: number;
  debug?: boolean;
  soapAction?: string;
  fetchImpl?: typeof fetch;
}

export class SoapTransport {
  private readonly parser = new XMLParser({
    ignoreAttributes: false,
    removeNSPrefix: true,
    parseTagValue: false,
    trimValues: true,
  });
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly options: SoapTransportOptions) {
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async post(endpoint: string, xml: string): Promise<Record<string, any>> {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      this.options.timeoutMs
    );
    try {
      if (this.options.debug) {
        console.error(`[SOAP] POST ${endpoint}`);
        console.error(maskSoapToken(xml));
      }
      const response = await this.fetchImpl(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "text/xml; charset=utf-8",
          Accept: "text/xml, application/xml",
          ...(this.options.soapAction
            ? { SOAPAction: this.options.soapAction }
            : {}),
        },
        body: xml,
        signal: controller.signal,
      });
      const responseText = await response.text();
      if (this.options.debug)
        console.error(`[SOAP] HTTP ${response.status}\n${responseText}`);

      // SOAP Fault pode vir tanto com HTTP 500 quanto com HTTP 200.
      const parsed = this.parse(responseText);
      const body = parsed?.Envelope?.Body;
      const fault = body?.Fault;
      if (fault) {
        throw new SoapFaultError(
          this.scalar(fault.faultstring) || "Falha SOAP sem descrição.",
          this.scalar(fault.faultcode) || undefined,
          fault.detail
        );
      }
      if (!response.ok) {
        throw new SoapTransportError(
          `HTTP ${response.status} retornado pelo serviço SOAP.`,
          response.status,
          responseText
        );
      }
      if (!body) throw new SoapParseError("Envelope SOAP sem Body.");
      return body;
    } catch (error) {
      if (
        error instanceof SoapFaultError ||
        error instanceof SoapTransportError ||
        error instanceof SoapParseError
      )
        throw error;
      if (error instanceof Error && error.name === "AbortError") {
        throw new SoapTransportError(
          `Timeout SOAP após ${this.options.timeoutMs} ms.`
        );
      }
      throw new SoapTransportError(
        "Falha de rede ao chamar o serviço SOAP.",
        undefined,
        String(error)
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  private parse(xml: string): Record<string, any> {
    try {
      const parsed = this.parser.parse(xml);
      if (!parsed || typeof parsed !== "object") throw new Error("XML vazio.");
      return parsed;
    } catch (error) {
      throw new SoapParseError(
        "Não foi possível interpretar a resposta XML.",
        error
      );
    }
  }

  private scalar(value: unknown): string {
    return value == null || typeof value === "object"
      ? ""
      : String(value).trim();
  }
}
