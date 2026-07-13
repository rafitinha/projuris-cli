#!/usr/bin/env node
import { confirm, input, select } from "@inquirer/prompts";
import chalk from "chalk";
import Table from "cli-table3";
import ora from "ora";
import { createServices } from "./factory.js";
import { loadDotEnv } from "./env.js";

loadDotEnv();

function printHelp(): void {
  console.log(`
Uso: projuris-cli [opção]

Opções:
  --help, -h       Exibe esta ajuda
  --version, -v    Exibe a versão

Fluxo interativo:
  1. Informa usuário de origem (ID e nome)
  2. Informa usuário de destino (ID e nome)
  3. Consulta e pagina permissões de 50 em 50
  4. Mostra a matriz de permissões
  5. Solicita confirmação antes das inclusões
`);
}

async function main(): Promise<void> {
  if (process.argv.includes("--help") || process.argv.includes("-h"))
    return printHelp();
  if (process.argv.includes("--version") || process.argv.includes("-v")) {
    console.log("1.0.0");
    return;
  }

  const environment = await select({
    message: "Selecione o ambiente:",
    choices: [
      { name: "Homologação", value: "HML" },
      { name: "Produção", value: "PRD" },
    ],
  });
  console.log(
    environment === "PRD"
      ? chalk.bgRed.white.bold(" AMBIENTE: PRODUÇÃO ")
      : chalk.bgYellow.black.bold(" AMBIENTE: HOMOLOGAÇÃO ")
  );
  if (
    environment === "PRD" &&
    !(await confirm({
      message: "Confirma o uso do ambiente de PRODUÇÃO?",
      default: false,
    }))
  )
    return;

  const source = {
    id: (await input({ message: "ID do usuário de origem:" })).trim(),
    name: (await input({ message: "Nome do usuário de origem:" })).trim(),
  };
  const target = {
    id: (await input({ message: "ID do usuário de destino:" })).trim(),
    name: (await input({ message: "Nome do usuário de destino:" })).trim(),
  };

  const spinner = ora("Consultando propriedades e montando o plano...").start();
  try {
    const { cloneService } = createServices(environment);
    const plan = await cloneService.createPlan(source, target);
    spinner.succeed(
      `Plano criado: ${plan.rows.length} tipos e ${plan.insertions.length} inclusões.`
    );

    const table = new Table({
      head: [
        "ID",
        "Tipo de requisição",
        "Requisitante",
        "Executor",
        "Aprovador",
        "Cancelador",
        "Gestor",
      ],
    });
    for (const row of plan.rows)
      table.push([
        row.requestTypeId,
        row.requestTypeName,
        row.requester ? "X" : "",
        row.executor ? "X" : "",
        row.approver ? "X" : "",
        row.canceller ? "X" : "",
        row.manager ? "X" : "",
      ]);
    console.log(table.toString());
    if (plan.insertions.length === 0) {
      console.log(chalk.yellow("Nenhuma propriedade encontrada para clonar."));
      return;
    }
    if (
      !(await confirm({
        message: `Efetuar ${plan.insertions.length} inclusões para ${target.name}?`,
        default: false,
      }))
    ) {
      console.log("Operação cancelada. Nenhuma alteração realizada.");
      return;
    }

    const executionSpinner = ora("Executando inclusões SOAP...").start();
    const result = await cloneService.execute(plan);
    if (result.errors.length === 0)
      executionSpinner.succeed(
        `${result.inserted.length} inclusões realizadas.`
      );
    else
      executionSpinner.warn(
        `Clone parcial: ${result.inserted.length} sucessos e ${result.errors.length} erros.`
      );
    if (result.errors.length) console.table(result.errors);
  } catch (error) {
    spinner.fail(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

main().catch(error => {
  console.error(
    chalk.red(error instanceof Error ? error.message : String(error))
  );
  process.exitCode = 1;
});
