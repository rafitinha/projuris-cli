export class SoapTransportError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly responseBody?: string
  ) {
    super(message);
    this.name = "SoapTransportError";
  }
}

export class SoapFaultError extends Error {
  constructor(
    message: string,
    public readonly faultCode?: string,
    public readonly detail?: unknown
  ) {
    super(message);
    this.name = "SoapFaultError";
  }

  get isNoRecords(): boolean {
    return (
      this.message.trim().toLocaleLowerCase("pt-BR") ===
      "consulta não retornou registros.".toLocaleLowerCase("pt-BR")
    );
  }
}

export class SoapParseError extends Error {
  constructor(
    message: string,
    public readonly causeValue?: unknown
  ) {
    super(message);
    this.name = "SoapParseError";
  }
}

export class SoapBusinessError extends Error {
  constructor(
    message: string,
    public readonly response?: unknown
  ) {
    super(message);
    this.name = "SoapBusinessError";
  }
}
