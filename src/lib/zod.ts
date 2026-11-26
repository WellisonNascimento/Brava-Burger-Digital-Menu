import { z } from "zod";

/**
 * O Zod v4 compila validadores com `new Function` por desempenho e, para isso,
 * testa se `eval` é permitido no momento em que cada schema é criado. Sob a
 * nossa Content-Security-Policy (sem 'unsafe-eval') esse teste geraria uma
 * violação de CSP. Ligar `jitless` aqui — antes de qualquer schema existir —
 * elimina por completo o uso de eval.
 *
 * Todo arquivo do app deve importar `z` DESTE módulo, nunca direto de "zod".
 */
z.config({ jitless: true });

export { z };