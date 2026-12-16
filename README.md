# Trilha

Protótipo local de um copiloto de carreira para organizar currículos, comparar oportunidades e planejar presença profissional.

## Executar

Abra `index.html` em um navegador moderno. O protótipo não exige instalação de pacotes nem servidor.

## O que já funciona

- Navegação entre visão geral, oportunidades, currículo, candidaturas e presença profissional.
- Busca de vagas de demonstração por cargo, competência e localização.
- Estimativa explicável de compatibilidade baseada nas competências cadastradas e no cargo desejado.
- Salvamento de vagas, perfil e currículo no `localStorage` do navegador.
- Copiloto especialista em RH para sugerir melhorias de perfil conforme o cargo-alvo, usando Ollama local ou um prompt para seu agente pessoal.
- Sugestões de perfil e rascunhos de posts com cópia manual e revisão da pessoa.
- Ideias de tipos de conexão e mensagens personalizáveis para envio manual.
- Controle visual deslizante entre os temas branco, cinza e escuro, com preferência salva neste dispositivo.
- Download do currículo demonstrativo em texto simples.
- Importação local de PDF, DOCX, TXT, MD e JSON Resume com revisão campo a campo antes de salvar.

As vagas, empresas, contagens e recomendações iniciais são dados fictícios para demonstração. Os links de candidatura usam domínios de exemplo. As recomendações de post e conexão contêm campos para preencher com fatos verdadeiros. Este projeto não integra LinkedIn, não coleta dados de terceiros e não publica, envia mensagens nem faz candidaturas automaticamente.

Currículos importados são lidos no navegador e não são enviados para um servidor. Arquivos podem ter até 15 MB; DOCX também limita a extração de cada entrada compactada. O leitor de PDF carrega o PDF.js v6.5.438 do jsDelivr quando um PDF é importado. PDFs escaneados sem camada de texto não são processados por OCR. O checklist de preenchimento mostra itens completos e não representa uma pontuação ATS.

## Agente de carreira com IA

Na página **Presença profissional**, o copiloto usa a especialidade/cargo-alvo e as competências, resumo e experiência do formulário para preparar sugestões de RH. Ele pede que a IA não invente métricas nem credenciais e que marque informações a confirmar.

Há duas formas de usar:

- **Ollama local:** ao clicar em **Analisar meu perfil**, o cargo-alvo, resumo, competências e experiência (sem os campos de nome e contatos) são enviados ao servidor Ollama local em `http://127.0.0.1:11434`. Revise os textos livres para remover dados pessoais que não queira compartilhar. Use um modelo baixado e executado localmente; modelos de nuvem do Ollama podem transmitir dados para processamento externo.
- **Agente pessoal:** **Preparar prompt** monta as instruções e o contexto do perfil; revise, copie e cole manualmente no seu agente, por exemplo [Claude](https://claude.ai), [Gemini](https://gemini.google.com/app), ChatGPT ou outro. A Trilha não chama esses serviços nem armazena chaves de API. Os dados só saem deste navegador se você decidir colar o prompt no serviço escolhido.

### Configurar Ollama local

1. Instale e inicie o [Ollama](https://ollama.com/download).
2. Baixe um modelo de chat, por exemplo:

   ```powershell
   ollama pull llama3.2
   ```

3. Na raiz do projeto, sirva a aplicação em uma origem local:

   ```powershell
   python -m http.server 8000 --bind 127.0.0.1
   ```

4. Abra `http://127.0.0.1:8000`, acesse **Presença profissional**, confira o nome do modelo e clique em **Analisar meu perfil**. O nome do modelo pode ser trocado por outro já instalado.

Se o navegador bloquear a conexão por CORS, permita a origem `http://127.0.0.1:8000` na variável `OLLAMA_ORIGINS` e reinicie o Ollama. No Windows, configure a variável de ambiente do usuário e encerre/reabra o Ollama; consulte a [documentação de origens web e configuração do Ollama](https://docs.ollama.com/faq#how-can-i-allow-additional-web-origins-to-access-ollama) e a [API de chat](https://docs.ollama.com/api/chat). A interface não aceita endpoints remotos para esta integração local.

Integrações automáticas com APIs hospedadas de Claude, Gemini ou outros provedores exigem um backend próprio. Não coloque chaves de API no JavaScript nem no `localStorage`; mantenha-as no servidor e encaminhe apenas os dados autorizados pelo usuário.

## Estrutura

```text
index.html          Estrutura das telas e navegação acessível
styles.css          Identidade visual responsiva
src/
  data.js           Perfil e vagas demonstrativas
  career-advisor.js Prompt de RH e integração com a API local do Ollama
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
6. Adicionar integrações opcionais com provedores de IA hospedados por meio de um backend seguro.
