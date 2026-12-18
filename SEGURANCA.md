# Seguranca do sistema Acetech

Este sistema usa Firebase Authentication para login e regras do Firestore
para proteger os dados. Nao existe senha escrita no codigo.

## Antes de publicar esta versao

1. No console do Firebase do projeto da empresa, ativar
   **Authentication > Sign-in method > E-mail/senha**.
2. Criar um usuario para cada pessoa em **Authentication > Users**.
   Cada pessoa usa o proprio e-mail e a propria senha.
3. No Firestore, criar a colecao `usuarios`. Para cada pessoa, criar um
   documento com o ID igual ao UID dela no Authentication, contendo:

   ```text
   nome: "Nome da pessoa"
   email: "pessoa@empresa.com.br"
   perfil: "colorista"
   ativo: true
   ```

   Perfis aceitos: `admin`, `lideranca`, `colorista`, `operador`, `estoque`.
4. Publicar as regras de `firestore.rules` no projeto
   (Firestore Database > Regras, ou `firebase deploy --only firestore:rules`).
5. Trocar `firebase-config.js` pela configuracao do projeto Firebase da
   empresa quando migrar. A configuracao do Firebase identifica o projeto;
   quem protege os dados sao o Authentication e as regras.
6. Testar com um usuario de cada perfil antes de liberar para a equipe:
   entrar, abrir cada modulo, tentar abrir modulo restrito sem permissao e
   conferir que o Firestore nega leitura sem login.

## Quem acessa o que

| Modulo | Perfis |
| --- | --- |
| Controle de Processo | colorista, operador, lideranca, admin |
| RAT | colorista, operador, lideranca, admin |
| Lotes de Tintas | colorista, operador (leitura), lideranca, admin |
| Performance | lideranca, admin |
| Estoque / Pedido | estoque, lideranca, admin |

## Cuidados permanentes

- Nunca colocar senha no codigo, em documento do Firestore ou em mensagem.
- Quando uma pessoa sair da empresa, desativar o usuario no Authentication
  e marcar `ativo: false` em `usuarios/{uid}`.
- O projeto Firebase e o repositorio devem ficar em contas da empresa,
  com pelo menos dois responsaveis da empresa como proprietarios.
- Manter backups/exportacoes periodicas do Firestore.
