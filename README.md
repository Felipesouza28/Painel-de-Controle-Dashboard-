# Gestão Clara — demonstração de gestão empresarial

Aplicação estática em HTML, CSS e JavaScript puro para organizar dados e rotinas de diferentes tipos de empresa. O nome provisório do produto e as configurações padrão ficam centralizados em `js/data-store.js`.

## Executar

Abra `index.html` em um navegador ou publique a pasta no GitHub Pages. Não há etapa de build nem dependências de framework. A demonstração pode ser acessada pelo botão **Conhecer a demonstração**.

O ZIP desta entrega contém os arquivos da aplicação que foram revisados ou substituídos. Ao mesclar no clone do repositório, extraia sobre a raiz e preserve configurações existentes, como `.github/workflows`.

## Módulos

- **Contatos:** cadastro, consulta, edição, exclusão, pesquisa e categorias configuráveis.
- **Catálogo:** produtos, serviços, materiais, recursos e outros itens, com categoria, código, unidade e preço.
- **Operações:** fluxos como pedidos, projetos, atendimentos e processos, com tipos e status editáveis.
- **Tarefas e agenda:** calendário, responsável, prioridade, situação e vínculos opcionais com contatos e operações.
- **Financeiro:** receitas, despesas, contas a receber e pagar, categoria, vencimento e situação.
- **Relatórios:** gráficos e consolidações calculados a partir dos lançamentos e operações existentes.
- **Configurações:** dados da empresa, módulos habilitados e vocabulário ajustável.

## Dados e compatibilidade

`js/data-store.js` centraliza o acesso às coleções por conta. Diferentes contas cadastradas usam espaços separados no LocalStorage, associados ao e-mail de acesso; a demonstração mantém seu próprio espaço. Dados antigos de `clients` são migrados para `contacts` na leitura, preservando os registros existentes. O segmento da empresa é informativo; não liga regras nem módulos automaticamente.

Esta é uma demonstração front-end: os dados ficam no navegador e não são sincronizados entre dispositivos. A autenticação e a senha armazenada localmente não são seguras para produção. Para uso real, será necessário migrar autenticação, autorização e persistência para um backend com proteção adequada.
