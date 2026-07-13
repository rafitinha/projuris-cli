import { describe, expect, it } from "vitest";
import { SoapTransport } from "../src/soap/SoapTransport.js";
import { SoapFaultError } from "../src/soap/errors.js";

const fault = `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">
<soapenv:Body><soapenv:Fault><faultcode>soapenv:Server</faultcode>
<faultstring>Consulta não retornou registros.</faultstring></soapenv:Fault></soapenv:Body></soapenv:Envelope>`;

describe("SoapTransport", () => {
  it("reconhece SOAP Fault mesmo com HTTP 500", async () => {
    const fetchImpl = async () =>
      new Response(fault, {
        status: 500,
        headers: { "Content-Type": "text/xml" },
      });
    const transport = new SoapTransport({
      timeoutMs: 1000,
      fetchImpl: fetchImpl as typeof fetch,
    });
    await expect(
      transport.post("http://localhost", "<xml/>")
    ).rejects.toMatchObject({
      name: "SoapFaultError",
      message: "Consulta não retornou registros.",
    });
    try {
      await transport.post("http://localhost", "<xml/>");
    } catch (error) {
      expect((error as SoapFaultError).isNoRecords).toBe(true);
    }
  });
});
