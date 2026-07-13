export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function xmlTag(name: string, value: string | number): string {
  return `<${name}>${escapeXml(String(value))}</${name}>`;
}

export function soapEnvelope(token: string, requestXml: string): string {
  return (
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" ` +
    `xmlns:web="http://webservices.projurisweb.virtuem.com.br">` +
    `<soapenv:Header/><soapenv:Body>${xmlTag("web:token", token)}${requestXml}</soapenv:Body>` +
    `</soapenv:Envelope>`
  );
}

export function maskSoapToken(xml: string): string {
  return xml.replace(/(<web:token>)([\s\S]*?)(<\/web:token>)/g, "$1***$3");
}
