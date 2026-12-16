# Trilha

Protótipo local de um copiloto de carreira para organizar currículos, comparar oportunidades e planejar presença profissional.

## Executar

Abra `index.html` em um navegador moderno. O protótipo não exige instalação de pacotes nem servidor.

## O que já funciona

- Navegação entre visão geral, oportunidades, currículo, candidaturas e presença profissional.
- Busca de vagas de demonstração por cargo, competência e localização.
- Estimativa explicável de compatibilidade baseada nas competências cadastradas e no cargo desejado.
- Salvamento de vagas, perfil e currículo no `localStorage` do navegador.
- Sugestões de perfil e rascunhos de posts com cópia manual e revisão da pessoa.
- Ideias de tipos de conexão e mensagens personalizáveis para envio manual.
- Download do currículo demonstrativo em texto simples.

As vagas, empresas, contagens e recomendações iniciais são dados fictícios para demonstração. Os links de candidatura usam domínios de exemplo. As recomendações de post e conexão contêm campos para preencher com fatos verdadeiros. Este projeto não integra LinkedIn, não coleta dados de terceiros e não publica nem envia nada automaticamente.

## Estrutura

```text
index.html          Estrutura das telas e navegação acessível
styles.css          Identidade visual responsiva
src/
  data.js           Perfil e vagas demonstrativas
  matching.js       Busca, normalização e compatibilidade explicável
  storage.js        Persistência local com tratamento de erros
  main.js           Eventos e renderização da interface
```

## Próximas etapas

1. Substituir dados demonstrativos por perfil importado ou preenchido pelo usuário.
2. Adicionar backend, autenticação, consentimento e armazenamento com controles compatíveis com a LGPD.
3. Integrar fontes de vagas por APIs e feeds autorizados, sempre com link para candidatura na fonte.
4. Implementar exportação DOCX/PDF e análise de currículo por vaga com critérios visíveis e auditáveis.
5. Solicitar e validar o acesso apropriado antes de integrar qualquer API do LinkedIn.
