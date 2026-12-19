# Acetech Embalagens — Casa de Tintas e Operação de Impressão

Sistema interno com portal e módulos para o controle de processo,
RAT, performance, lotes de tintas, estoque e pedido de tintas.

## Estrutura

| Pasta/arquivo | Conteúdo |
| --- | --- |
| `index.html`, `style.css`, `script.js` | Portal e tela de login |
| `controle-processo/` | Ficha do colorista e do operador |
| `rat/` | Registro oficial FR-094 a partir da ficha |
| `performance/` | Delta, tempo de acerto, meses e backup das fichas |
| `lotes/` | Painel mestre dos lotes de tintas |
| `estoque-tintas/` | Contagem do estoque de tintas |
| `estoque-pedido/` | Pedido de tintas |
| `shared/tintas.js` | Lista mestre única de grupos e cores |
| `shared/ui.js`, `shared/ui.css` | Utilidades e estilos compartilhados |
| `auth.js` | Login individual e proteção dos módulos por perfil |
| `firebase-config.js` | Configuração pública do projeto Firebase |
| `firestore.rules` | Regras de acesso do banco de dados |
| `SEGURANCA.md` | Passos e cuidados da ativação da segurança |
| `favicon.svg` | Ícone da logo Acetech usado nas abas |

## Perfis de acesso

`admin`, `lideranca`, `colorista`, `operador` e `estoque`.
Cada usuário entra com e-mail e senha próprios e precisa de um
documento ativo em `usuarios/{uid}` no Firestore.

## Cuidados

- Alterações entram por branch e pull request, com preview aprovado
  antes de atualizar o site.
- A branch `backup/antes-seguranca-2026-12-17` guarda o estado
  anterior à ativação da segurança e não deve ser alterada.
- Senhas e credenciais não ficam neste repositório.
