# Scripts de desenvolvimento e manutenção / Development and maintenance scripts

## Português (Brasil)
Reúne utilitários de desenvolvimento, auditoria, QA, correção e manutenção. A pasta contém scripts de setup e também patches históricos com nomes específicos de tarefas.

Antes de executar um script:
1. leia o conteúdo e confirme o escopo de arquivos que ele altera;
2. verifique se é idempotente e se cria backup;
3. execute primeiro em branch/clone descartável;
4. revise o diff antes de publicar.

Não execute patches antigos em lote apenas porque estão no diretório. Scripts não substituem revisão de código nem validação automatizada.

## English
Contains development, audit, QA, repair, and maintenance utilities. The directory includes setup scripts as well as historical patches tied to specific tasks.

Before running a script:
1. read it and confirm which files it changes;
2. check whether it is idempotent and creates a backup;
3. run it first in a disposable branch or clone;
4. review the diff before publishing.

Do not run historical patches in bulk just because they are present. Scripts do not replace code review or automated validation.
