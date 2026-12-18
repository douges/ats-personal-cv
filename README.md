# Trilha

Protótipo local de um copiloto de carreira para organizar currículos, comparar oportunidades e planejar presença profissional.

## Executar

No Windows, com Python instalado, execute na raiz do projeto:

```powershell
.\run-local.ps1
```

O script cria o ambiente virtual `.venv` na primeira execução e inicia o servidor estático usando apenas a biblioteca padrão do Python, sem instalar dependências. Abra `http://127.0.0.1:8000` no navegador e use `Ctrl+C` no terminal para encerrar.

Para criar o ambiente antes de iniciar o servidor:

```powershell
python -m venv .venv
.\run-local.ps1
```

O diretório `.venv` é local e não deve ser enviado ao Git.

## O que já funciona

- Navegação entre visão geral, oportunidades, currículo, candidaturas e presença profissional.
- Busca de vagas de demonstração por cargo, competência e localização.
- Estimativa explicável de compatibilidade baseada nas competências cadastradas e no cargo desejado.
- Salvamento de vagas, perfil e currículo no `localStorage` do navegador.
- Kit de candidatura para qualquer ATS: adapta o perfil do LinkedIn à vaga, prepara carta de apresentação, pesquisa pessoas no LinkedIn por cargo/empresa e abre o link oficial informado.
- Copiloto especialista em RH para sugerir melhorias de perfil conforme o cargo-alvo, usando Ollama local ou um prompt para seu agente pessoal.
- Sugestões de perfil e rascunhos de posts com cópia manual e revisão da pessoa.
- Ideias de tipos de conexão e mensagens personalizáveis para envio manual.
- Controle visual deslizante entre os temas branco, cinza e escuro, com preferência salva neste dispositivo.
- Download do currículo demonstrativo em texto simples.
- Importação local de PDF, DOCX, TXT, MD e JSON Resume com revisão campo a campo antes de salvar.

As vagas, empresas, contagens e recomendações iniciais são dados fictícios para demonstração. Os links dessas vagas usam domínios de exemplo; no kit de candidatura, você informa o link real da vaga. Este protótipo não autentica contas do LinkedIn ou de ATS, não lê páginas nem conexões, não publica, não envia mensagens/convites e não submete candidaturas. Os links de busca são abertos no próprio LinkedIn, e a candidatura é sempre revisada e enviada por você na plataforma de origem.

Currículos importados são lidos no navegador e não são enviados para um servidor. Arquivos podem ter até 15 MB; DOCX também limita a extração de cada entrada compactada. O leitor de PDF carrega o PDF.js v6.5.438 do jsDelivr quando um PDF é importado. PDFs escaneados sem camada de texto não são processados por OCR. O checklist de preenchimento mostra itens completos e não representa uma pontuação ATS.

## LinkedIn, Gupy e outras plataformas

O kit de candidatura aceita uma descrição e um link HTTPS de vaga do LinkedIn, Gupy ou outro ATS. A partir desses dados, é possível pedir ao Ollama um perfil LinkedIn/experiências alinhados ou uma carta de apresentação, ou preparar um prompt para um agente externo. O perfil e a descrição só são enviados ao Ollama quando você solicita a geração; prompts externos só saem do navegador se você decidir copiá-los e colá-los. A busca de conexões abre uma pesquisa pública do LinkedIn com cargo e empresa como palavras-chave — não lê resultados nem envia convites.

**Login OAuth do LinkedIn ainda não está ativado.** O [Sign In with LinkedIn via OpenID Connect](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2) exige cadastrar um app no portal de desenvolvedores, habilitar o produto e implementar o fluxo de autorização em um backend seguro. Os escopos documentados (`openid`, `profile`, `email`) fornecem identidade e dados básicos, não acesso geral para alterar o perfil. A [Profile API](https://learn.microsoft.com/en-us/linkedin/shared/integrations/people/profile-api) é restrita a desenvolvedores aprovados; não presuma acesso a experiências completas, conexões ou escrita no perfil.

As APIs públicas da [Gupy](https://developers.gupy.io/docs/autenticação.md) são voltadas a integrações de empresas e exigem token associado a plano Premium ou Enterprise. A [API de página de carreiras](https://developers.gupy.io/docs/fluxo-de-pagina-de-carreiras.md) documenta a leitura das vagas publicadas pela empresa; não é uma API pública de candidatura para pessoas candidatas. Por isso, a Trilha abre o endereço oficial e deixa o envio sob controle da pessoa.

### Referências de produto

O fluxo combina padrões encontrados em ferramentas existentes, sem copiar código ou conteúdo: [Teal](https://www.tealhq.com/tools/ai-resume-builder) associa currículo a uma descrição de vaga; [Huntr](https://huntr.co/) reúne acompanhamento de vagas, currículos e cartas; e [Jobscan](https://www.jobscan.co/linkedin-optimization) compara palavras-chave de vagas com perfis do LinkedIn. A Trilha aplica esses conceitos em um fluxo local com revisão humana e links para as plataformas de origem.

## Agente de carreira com IA

Na página **Presença profissional**, o copiloto usa a especialidade/cargo-alvo e as competências, resumo e experiência do formulário para preparar sugestões de RH. Na página **Encontrar vagas**, o kit de candidatura usa também o cargo, empresa e descrição da oportunidade para sugerir versões de título, seção “Sobre”, experiências e carta de apresentação. Ele pede que a IA não invente métricas nem credenciais e que marque informações a confirmar.

Há duas formas de usar:

- **Ollama local:** ao clicar em **Analisar meu perfil** ou gerar materiais para uma vaga, o cargo-alvo, resumo, competências e experiência (sem os campos de nome e contato) são enviados ao servidor Ollama local em `http://127.0.0.1:11434`; para materiais de candidatura, também são enviados cargo, empresa e descrição da vaga. Revise os textos livres para remover dados pessoais que não queira compartilhar. Use um modelo baixado e executado localmente; modelos de nuvem do Ollama podem transmitir dados para processamento externo.
- **Agente pessoal:** os botões **Preparar prompt** montam instruções e contexto do perfil/vaga; revise, copie e cole manualmente no seu agente, por exemplo [Claude](https://claude.ai), [Gemini](https://gemini.google.com/app), ChatGPT ou outro. A Trilha não chama esses serviços nem armazena chaves de API. Os dados só saem deste navegador se você decidir colar o prompt no serviço escolhido.

### Configurar Ollama local

1. Instale e inicie o [Ollama](https://ollama.com/download).
2. Baixe um modelo de chat, por exemplo:

   ```powershell
   ollama pull llama3.2
   ```

3. Na raiz do projeto, inicie o servidor local:

   ```powershell
   .\run-local.ps1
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
  main.js           Eventos, kit de candidatura e renderização da interface
  resume-import.js  Extração local de PDF, DOCX, texto e JSON Resume
  matching.js       Busca, normalização e compatibilidade explicável
  storage.js        Persistência local com tratamento de erros
```

## Próximas etapas

1. Substituir dados demonstrativos por perfil importado ou preenchido pelo usuário.
2. Adicionar backend, consentimento e armazenamento com controles compatíveis com a LGPD.
3. Implementar OAuth do LinkedIn somente após criar o app e habilitar os produtos/escopos aprovados; nunca expor segredos no navegador.
4. Integrar fontes de vagas por APIs e feeds autorizados, sempre com link para candidatura na fonte.
5. Implementar exportação DOCX/PDF e análise de currículo por vaga com critérios visíveis e auditáveis.
6. Adicionar integrações opcionais com provedores de IA hospedados por meio de um backend seguro.
