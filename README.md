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
- Controle visual deslizante entre os temas branco, cinza e escuro, com preferência salva neste dispositivo.
- Download do currículo demonstrativo em texto simples.
- Importação local de PDF, DOCX, TXT, MD e JSON Resume com revisão campo a campo antes de salvar.

As vagas, empresas, contagens e recomendações iniciais são dados fictícios para demonstração. Os links de candidatura usam domínios de exemplo. As recomendações de post e conexão contêm campos para preencher com fatos verdadeiros. Este projeto não integra LinkedIn, não coleta dados de terceiros e não publica nem envia nada automaticamente.

Currículos importados são lidos no navegador e não são enviados para um servidor. Arquivos podem ter até 15 MB; DOCX também limita a extração de cada entrada compactada. O leitor de PDF carrega o PDF.js v6.5.438 do jsDelivr quando um PDF é importado; o texto do currículo continua no dispositivo. PDFs escaneados sem camada de texto não são processados por OCR. O checklist de preenchimento mostra itens completos e não representa uma pontuação ATS.

## Estrutura

```text
index.html          Estrutura das telas e navegação acessível
styles.css          Identidade visual responsiva
src/
  data.js           Perfil e vagas demonstrativas
  resume-import.js  Extração local de PDF, DOCX, texto e JSON Resume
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
