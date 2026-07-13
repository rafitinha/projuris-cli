import { escapeXml } from "./xml.js";

export interface FilterCondition {
  context: string;
  field: string;
  operator: string;
  displayValue: string;
  value: string;
}

export class ProjurisFilterBuilder {
  static build(conditions: FilterCondition[]): string {
    const expressions = conditions.map(
      item =>
        `{c:{ctx:"${this.escapeDsl(item.context)}",` +
        `f:"${this.escapeDsl(item.field)}",` +
        `o:"${this.escapeDsl(item.operator)}",` +
        `v1:"${this.escapeDsl(item.displayValue)}",` +
        `vc:"${this.escapeDsl(item.value)}"}}`
    );
    // Escapa uma única vez para incorporar a DSL como texto dentro do XML.
    return escapeXml(`{gA:[${expressions.join(",")}]}`);
  }

  private static escapeDsl(value: string): string {
    return value
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/[\r\n]/g, " ")
      .trim();
  }
}
