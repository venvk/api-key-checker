<p align="center">
  <img src="assets/banner.png" alt="AI API Key Checker" width="100%">
</p>

<h1 align="center">AI API Key Checker</h1>

<p align="center">
  Check your AI API keys inside Obsidian: which ones work, how much money or quota is left, and when limits reset.
</p>

<p align="center">
  <a href="#supported-providers"><img alt="295 providers" src="https://img.shields.io/badge/providers-295-8a5cf5?style=for-the-badge&labelColor=1c1c1c"></a>
  <a href="https://community.obsidian.md/plugins/api-key-checker"><img alt="Obsidian community plugin" src="https://img.shields.io/badge/obsidian-plugin-8a5cf5?style=for-the-badge&labelColor=1c1c1c&logo=obsidian&logoColor=a88bfa"></a>
  <a href="https://github.com/venvk/api-key-checker/releases"><img alt="Version" src="https://img.shields.io/github/v/release/venvk/api-key-checker?style=for-the-badge&labelColor=1c1c1c&label=version&color=2f81f7"></a>
  <a href="https://github.com/venvk/api-key-checker/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/venvk/api-key-checker/total?style=for-the-badge&labelColor=1c1c1c&color=3fb950"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-e0a82e?style=for-the-badge&labelColor=1c1c1c"></a>
</p>

<p align="center">
  <img src="assets/icons/claude.png" width="28" height="28" alt="Claude">&nbsp;&nbsp;
  <img src="assets/icons/openai.png" width="28" height="28" alt="OpenAI">&nbsp;&nbsp;
  <img src="assets/icons/google.png" width="28" height="28" alt="Google">&nbsp;&nbsp;
  <img src="assets/icons/deepseek.png" width="28" height="28" alt="DeepSeek">&nbsp;&nbsp;
  <img src="assets/icons/mistral.png" width="28" height="28" alt="Mistral">&nbsp;&nbsp;
  <img src="assets/icons/xai.png" width="28" height="28" alt="xAI">&nbsp;&nbsp;
  <img src="assets/icons/openrouter.png" width="28" height="28" alt="OpenRouter">&nbsp;&nbsp;
  <img src="assets/icons/groq.png" width="28" height="28" alt="Groq">&nbsp;&nbsp;
  <img src="assets/icons/nvidia.png" width="28" height="28" alt="NVIDIA">&nbsp;&nbsp;
  <img src="assets/icons/hugging-face.png" width="28" height="28" alt="Hugging Face">&nbsp;&nbsp;
  <img src="assets/icons/perplexity.png" width="28" height="28" alt="Perplexity">&nbsp;&nbsp;
  <img src="assets/icons/elevenlabs.png" width="28" height="28" alt="ElevenLabs">&nbsp;&nbsp;
  <img src="assets/icons/ollama.png" width="28" height="28" alt="Ollama">&nbsp;&nbsp;
  <img src="assets/icons/cohere.png" width="28" height="28" alt="Cohere">
</p>

## Features

- **Real checks.** Every key is tested against its provider's API.
- **Bad key or empty account.** A rejected key shows `INVALID`. A working key with no credit or quota shows `LIMIT`.
- **Money and limits.** The panel shows balance, spend, key limit, reset time and expiry date when the provider reports them. Columns appear only when at least one key has a value for them; `∞` next to such keys means no limit or no expiry date.
- **Many keys at once.** Paste a list, one key per line.
- **Your order.** Keys stay in the order you added them, and you can drag provider sections.
- **Quick copy.** Click a masked key to copy it, or hover to see it in full.

## Installation

1. In Obsidian, open **Settings > Community plugins > Browse**.
2. Search for **AI API Key Checker**, or open its [catalog page](https://community.obsidian.md/plugins/api-key-checker).
3. Install and enable it.

<details>
<summary>Install manually or with BRAT</summary>

**Manually:** download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/venvk/api-key-checker/releases/latest) into `YourVault/.obsidian/plugins/api-key-checker/`. Then reload the list in **Settings > Community plugins** and enable the plugin.

**With [BRAT](https://github.com/TfTHacker/obsidian42-brat):** add `venvk/api-key-checker`.

</details>

## Usage

1. Click the key icon in the left ribbon, or run the command **AI API Key Checker: Open panel**.
2. Click **Add key**, choose a provider and paste one or more keys.
3. Click **Refresh** to check everything again, or use the button next to a key or provider to check only that one.

| Status | Meaning |
|---|---|
| 🟢 `OK` | The key works. Some providers show the remaining quota here instead, such as `949/2,000`. |
| 🟡 `LIMIT` | The key works, but its credit or quota has run out. |
| 🔴 `INVALID` | The provider rejected the key. |
| 🟠 `ERROR` | The check failed because of the network, a timeout or a provider problem. Temporary errors are retried. |

## Supported providers

Open a group to see what the plugin shows for each provider and how it checks the key. A "test message" is a chat request limited to one token. See [Privacy](#privacy) for what it can cost.

<details>
<summary><b>AI models</b> (13)</summary>

| Provider | What you see | How it is checked |
|---|---|---|
| <img src="assets/icons/claude.png" width="20" height="20" alt=""> **Claude Code API** | Validity, empty credit (Anthropic API keys) | Model list and test message |
| <img src="assets/icons/claude.png" width="20" height="20" alt=""> **Claude Code Plan** | Pro or Max plan, 5-hour and 7-day usage with reset times | Claude Code login, no API key |
| <img src="assets/icons/cohere.png" width="20" height="20" alt=""> **Cohere** | Validity | Model list |
| <img src="assets/icons/deepseek.png" width="20" height="20" alt=""> **DeepSeek** | Balance | Balance API |
| <img src="assets/icons/google.png" width="20" height="20" alt=""> **Google** | Validity, daily quota and its reset (Gemini) | Model list and test message |
| <img src="assets/icons/minimax.png" width="20" height="20" alt=""> **MiniMax** | Validity, empty balance | Model list and test message |
| <img src="assets/icons/mistral.png" width="20" height="20" alt=""> **Mistral** | Validity, missing plan or spent budget | Model list and test message |
| <img src="assets/icons/moonshot-ai.png" width="20" height="20" alt=""> **Moonshot AI** | Balance (Kimi) | Balance API |
| <img src="assets/icons/openai.png" width="20" height="20" alt=""> **OpenAI** | Validity, empty credit, spending limit reached | Model list and test message |
| <img src="assets/icons/perplexity.png" width="20" height="20" alt=""> **Perplexity** | Validity | Model list |
| <img src="assets/icons/xai.png" width="20" height="20" alt=""> **xAI** | Validity, blocked key, empty credit (Grok) | Key info API and test message |
| <img src="assets/icons/xiaomi-mimo.png" width="20" height="20" alt=""> **Xiaomi MiMo** | Validity, empty balance | Model list and test message |
| <img src="assets/icons/z-ai.png" width="20" height="20" alt=""> **Z.AI** | Validity, empty balance, reset time | Model list and test message to a free model |

</details>

<details>
<summary><b>Gateways and hosting</b> (20)</summary>

| Provider | What you see | How it is checked |
|---|---|---|
| <img src="assets/icons/agentrouter.png" width="20" height="20" alt=""> **AgentRouter** | Spend, key limit, expiry; balance with a console token | Billing API; test message without a console token |
| <img src="assets/icons/cerebras.png" width="20" height="20" alt=""> **Cerebras** | Validity, rate limit | Model list and test message |
| <img src="assets/icons/deepinfra.png" width="20" height="20" alt=""> **DeepInfra** | Balance, spend, spending limit | Billing API |
| <img src="assets/icons/fireworks.png" width="20" height="20" alt=""> **Fireworks** | Validity, empty credit, suspended account | Model list and test message |
| <img src="assets/icons/groq.png" width="20" height="20" alt=""> **Groq** | Requests left today, reset | Model list and test message |
| <img src="assets/icons/hugging-face.png" width="20" height="20" alt=""> **Hugging Face** | Validity, spent monthly credits | Token info and test message |
| <img src="assets/icons/inferway.png" width="20" height="20" alt=""> **Inferway** | Validity, reset after a rate limit | Test message |
| <img src="assets/icons/novita-ai.png" width="20" height="20" alt=""> **Novita AI** | Balance | Balance API |
| <img src="assets/icons/nvidia.png" width="20" height="20" alt=""> **NVIDIA** | Validity, reset after a rate limit | Test message |
| <img src="assets/icons/ollama.png" width="20" height="20" alt=""> **Ollama** | Balance, monthly allowance, reset | Balance API |
| <img src="assets/icons/opencode.svg" width="20" height="20" alt=""> **OpenCode** | Spend for 30 days, limit reset, expiry | Console API and test message to a free model |
| <img src="assets/icons/openrouter.png" width="20" height="20" alt=""> **OpenRouter** | Balance, spend, key limit, free requests left today, reset, expiry | Key info and credits API |
| <img src="assets/icons/poe.png" width="20" height="20" alt=""> **Poe** | Points left | Points API |
| <img src="assets/icons/sandbase.png" width="20" height="20" alt=""> **SandBase** | Balance, reset after a rate limit | Balance API and test message |
| <img src="assets/icons/together-ai.png" width="20" height="20" alt=""> **Together AI** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/tokenharbor.png" width="20" height="20" alt=""> **TokenHarbor** | Free allowance, reset | Allowance API |
| <img src="assets/icons/tokenrouter.png" width="20" height="20" alt=""> **TokenRouter** | Balance, spend, key limit, expiry | Token info API |
| <img src="assets/icons/venice-ai.png" width="20" height="20" alt=""> **Venice AI** | Balance, daily DIEM allowance, reset, expiry | Key limits API |
| <img src="assets/icons/vercel-ai-gateway.png" width="20" height="20" alt=""> **Vercel AI Gateway** | Balance, spend | Credits API |
| <img src="assets/icons/xingchiapi.svg" width="20" height="20" alt=""> **XingchiAPI** | Balance, spend, key limit, reset, expiry | Usage API |

</details>

<details>
<summary><b>OpenAI-compatible providers</b> (256)</summary>

The plugin shows money and limits where the provider documents an API for them. For the rest it can tell a working key from a rejected one and from one that ran out of credit.

| Provider | What you see | How it is checked |
|---|---|---|
| <img src="assets/icons/302-ai.png" width="20" height="20" alt=""> **302.AI** | Balance, spend, key limit, reset, expiry | Usage API |
| <img src="assets/icons/50x.png" width="20" height="20" alt=""> **50X** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/abacus.png" width="20" height="20" alt=""> **Abacus** | Validity, empty credit | Test message |
| <img src="assets/icons/abliteratedllm.png" width="20" height="20" alt=""> **AbliteratedLLM** | Balance, spend, key limit, expiry | Balance API |
| <img src="assets/icons/abliteration-ai.png" width="20" height="20" alt=""> **abliteration.ai** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/above-dev.svg" width="20" height="20" alt=""> **above.dev** | Validity, empty credit | Test message |
| <img src="assets/icons/adaption.png" width="20" height="20" alt=""> **Adaption** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/adzuki-ai.png" width="20" height="20" alt=""> **Adzuki AI** | Spend, key limit, expiry | Token info API; test message for an unlimited key |
| <img src="assets/icons/agnes-ai.png" width="20" height="20" alt=""> **Agnes AI** | Spend, key limit, expiry | Billing API; test message for an unlimited key |
| <img src="assets/icons/ai-power-grid.png" width="20" height="20" alt=""> **AI Power Grid** | Validity, empty credit | Test message |
| <img src="assets/icons/ai-stupid-level.png" width="20" height="20" alt=""> **AI Stupid Level** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/ai-and.png" width="20" height="20" alt=""> **ai&** | Balance | Balance API |
| <img src="assets/icons/ai-router.svg" width="20" height="20" alt=""> **AI-ROUTER** | Balance, spend, key limit, reset, expiry | Usage API |
| <img src="assets/icons/ai-ml-api.png" width="20" height="20" alt=""> **AI/ML API** | Balance | Balance API |
| <img src="assets/icons/aigrow.png" width="20" height="20" alt=""> **AIGROW** | Balance, or spend, key limit and reset | Balance API |
| <img src="assets/icons/aihubmix.png" width="20" height="20" alt=""> **AIHubMix** | Validity, empty credit | Test message |
| <img src="assets/icons/aixy.png" width="20" height="20" alt=""> **Aixy** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/aki-io.png" width="20" height="20" alt=""> **AKI.IO** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/alibaba.png" width="20" height="20" alt=""> **Alibaba** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/alibaba-china.png" width="20" height="20" alt=""> **Alibaba (China)** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/alibaba-coding-plan.png" width="20" height="20" alt=""> **Alibaba Coding Plan** | Validity, empty credit | Test message |
| <img src="assets/icons/alibaba-coding-plan-china.png" width="20" height="20" alt=""> **Alibaba Coding Plan (China)** | Validity, empty credit | Test message |
| <img src="assets/icons/alibaba-token-plan.png" width="20" height="20" alt=""> **Alibaba Token Plan** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/alibaba-token-plan-china.png" width="20" height="20" alt=""> **Alibaba Token Plan (China)** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/ambient.png" width="20" height="20" alt=""> **Ambient** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/amd-token-factory-china.png" width="20" height="20" alt=""> **AMD Token Factory (China)** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/amd-token-lab-global.png" width="20" height="20" alt=""> **AMD Token Lab (Global)** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/anonrouter.png" width="20" height="20" alt=""> **AnonRouter** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/anyapi.png" width="20" height="20" alt=""> **AnyAPI** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/apiko.png" width="20" height="20" alt=""> **APIKO** | Spend, key limit, expiry | Billing API; test message for an unlimited key |
| <img src="assets/icons/arcee.png" width="20" height="20" alt=""> **Arcee** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/architect-inference.png" width="20" height="20" alt=""> **Architect Inference** | Validity, empty credit | Test message |
| <img src="assets/icons/augure.png" width="20" height="20" alt=""> **Augure** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/auriko.png" width="20" height="20" alt=""> **Auriko** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/bailing.png" width="20" height="20" alt=""> **Bailing** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/baseten.png" width="20" height="20" alt=""> **Baseten** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/bee-by-heossi.png" width="20" height="20" alt=""> **Bee by HEOSSI** | Validity, empty credit | Test message |
| <img src="assets/icons/berget-ai.png" width="20" height="20" alt=""> **Berget.AI** | Validity, empty credit | Test message |
| <img src="assets/icons/blue-claw.png" width="20" height="20" alt=""> **Blue Claw** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/bothub.png" width="20" height="20" alt=""> **Bothub** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/boundless.png" width="20" height="20" alt=""> **Boundless** | Balance, spend, key limit | Credits API |
| <img src="assets/icons/bumo-router.png" width="20" height="20" alt=""> **Bumo Router** | Validity, empty credit | Test message |
| <img src="assets/icons/byteplus-modelark.png" width="20" height="20" alt=""> **BytePlus ModelArk** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/charm-hyper.png" width="20" height="20" alt=""> **Charm Hyper** | Hypercredits left | Credits API |
| <img src="assets/icons/cheapaimodel.png" width="20" height="20" alt=""> **cheapaimodel** | Spend, key limit, expiry | Billing API; test message for an unlimited key |
| <img src="assets/icons/cheapesttoken.png" width="20" height="20" alt=""> **CheapestToken** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/cheapllm-shop.png" width="20" height="20" alt=""> **cheapllm.shop** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/chutes.png" width="20" height="20" alt=""> **Chutes** | Balance | Balance API; test message when the balance is empty |
| <img src="assets/icons/claudinio.png" width="20" height="20" alt=""> **Claudinio** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/clinepass.png" width="20" height="20" alt=""> **ClinePass** | Validity, empty credit | Test message |
| <img src="assets/icons/cloudcode-one.svg" width="20" height="20" alt=""> **CloudCode.ONE** | Spend, budget, reset, expiry | Key info API; test message for a key without a budget |
| <img src="assets/icons/cloudferro-sherlock.png" width="20" height="20" alt=""> **CloudFerro Sherlock** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/commandcode.png" width="20" height="20" alt=""> **CommandCode** | Validity, empty credit | Test message |
| <img src="assets/icons/concentrate.png" width="20" height="20" alt=""> **Concentrate** | Validity, empty credit | Test message |
| <img src="assets/icons/confidential-ai.png" width="20" height="20" alt=""> **Confidential AI** | Validity, empty credit | Test message |
| <img src="assets/icons/coralbricks.png" width="20" height="20" alt=""> **CoralBricks** | Balance | Credits API |
| <img src="assets/icons/coreweave-w-and-b-inference.png" width="20" height="20" alt=""> **CoreWeave (W&B Inference)** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/cortecs.png" width="20" height="20" alt=""> **Cortecs** | Validity, empty credit | Test message |
| <img src="assets/icons/crossmodel.png" width="20" height="20" alt=""> **CrossModel** | Balance | Credits API |
| <img src="assets/icons/crusoe.png" width="20" height="20" alt=""> **Crusoe** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/devpass-llm-gateway.png" width="20" height="20" alt=""> **DevPass (LLM Gateway)** | Plan credits left, spend, key limit, reset | Key info API |
| <img src="assets/icons/digitalocean.png" width="20" height="20" alt=""> **DigitalOcean** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/dinference.png" width="20" height="20" alt=""> **DInference** | Spend, budget, reset, expiry | Key info API; test message for a key without a budget |
| <img src="assets/icons/dothoosh.png" width="20" height="20" alt=""> **DotHoosh** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/doubleword.png" width="20" height="20" alt=""> **Doubleword** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/ebcloud.png" width="20" height="20" alt=""> **EBCloud** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/echo.png" width="20" height="20" alt=""> **Echo** | Validity, empty credit | Test message |
| <img src="assets/icons/eden-ai.png" width="20" height="20" alt=""> **Eden AI** | Spend, budget, reset, expiry | Key info API; test message for a key without a budget |
| <img src="assets/icons/empiriolabs-ai.png" width="20" height="20" alt=""> **EmpirioLabs AI** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/engy.png" width="20" height="20" alt=""> **engy** | Validity, empty credit | Test message |
| <img src="assets/icons/entrim.png" width="20" height="20" alt=""> **Entrim** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/evroc.png" width="20" height="20" alt=""> **evroc** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/ezkielyna.png" width="20" height="20" alt=""> **Ezkielyna** | Spend, key limit, expiry | Token info API; test message for an unlimited key |
| <img src="assets/icons/fortytwo.png" width="20" height="20" alt=""> **Fortytwo** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/freemodel.svg" width="20" height="20" alt=""> **FreeModel** | Validity, empty credit | Test message |
| <img src="assets/icons/friendli.png" width="20" height="20" alt=""> **Friendli** | Validity, empty credit | Test message |
| <img src="assets/icons/frogbot.png" width="20" height="20" alt=""> **FrogBot** | Balance | Credits API |
| <img src="assets/icons/gisoo.png" width="20" height="20" alt=""> **Gisoo** | Validity, empty credit | Test message |
| <img src="assets/icons/gmi-cloud.png" width="20" height="20" alt=""> **GMI Cloud** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/graphn.svg" width="20" height="20" alt=""> **GraphN** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/greenpt.png" width="20" height="20" alt=""> **GreenPT** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/helicone.png" width="20" height="20" alt=""> **Helicone** | Validity, empty credit | Test message |
| <img src="assets/icons/hetzner.png" width="20" height="20" alt=""> **Hetzner** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/hopper.png" width="20" height="20" alt=""> **Hopper** | Balance | Balance API |
| <img src="assets/icons/hostinger-router.png" width="20" height="20" alt=""> **Hostinger Router** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/hpc-ai.png" width="20" height="20" alt=""> **HPC-AI** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/huawei-cloud-maas.png" width="20" height="20" alt=""> **Huawei Cloud MAAS** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/hubris.png" width="20" height="20" alt=""> **Hubris** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/humain.png" width="20" height="20" alt=""> **HUMAIN** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/impossibl.png" width="20" height="20" alt=""> **Impossibl** | Balance | Credits API |
| <img src="assets/icons/inception.png" width="20" height="20" alt=""> **Inception** | Validity, empty credit | Test message |
| <img src="assets/icons/inceptron.png" width="20" height="20" alt=""> **Inceptron** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/inco.png" width="20" height="20" alt=""> **Inco** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/infer-by-flow7.png" width="20" height="20" alt=""> **Infer by Flow7** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/inferall.png" width="20" height="20" alt=""> **InferAll** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/inference-apis.png" width="20" height="20" alt=""> **Inference APIs** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/inference-cooperative.png" width="20" height="20" alt=""> **Inference Cooperative** | Spend, budget, reset, expiry | Key info API; test message for a key without a budget |
| <img src="assets/icons/inference-net.png" width="20" height="20" alt=""> **Inference.net** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/inferris.png" width="20" height="20" alt=""> **Inferris** | Spend, key limit, expiry | Token info API; test message for an unlimited key |
| <img src="assets/icons/inferx.png" width="20" height="20" alt=""> **InferX** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/io-net.png" width="20" height="20" alt=""> **IO.NET** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/isoquant.png" width="20" height="20" alt=""> **Isoquant** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/iteracompute.svg" width="20" height="20" alt=""> **IteraCompute** | Validity, empty credit | Test message |
| <img src="assets/icons/jalapeno-cloud.png" width="20" height="20" alt=""> **Jalapeno Cloud** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/jiekou-ai.png" width="20" height="20" alt=""> **Jiekou.AI** | Validity, empty credit | Test message |
| <img src="assets/icons/joingonka.svg" width="20" height="20" alt=""> **JoinGonka** | Validity, empty credit | Test message |
| <img src="assets/icons/jzstoken.svg" width="20" height="20" alt=""> **JZSTOKEN** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/keln.png" width="20" height="20" alt=""> **Keln** | Validity, empty credit | Test message |
| <img src="assets/icons/kenari.png" width="20" height="20" alt=""> **Kenari** | Balance in rupiah | Balance API |
| <img src="assets/icons/kilo-gateway.png" width="20" height="20" alt=""> **Kilo Gateway** | Balance | Balance API; test message when the balance is empty |
| <img src="assets/icons/kimchi-inference.png" width="20" height="20" alt=""> **Kimchi Inference** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/kimi-for-coding-kimi-ai.png" width="20" height="20" alt=""> **Kimi For Coding (kimi.ai)** | Allowance left, reset | Usage API |
| <img src="assets/icons/kimi-for-coding-kimi-com.png" width="20" height="20" alt=""> **Kimi For Coding (kimi.com)** | Allowance left, reset | Usage API |
| <img src="assets/icons/kitani.svg" width="20" height="20" alt=""> **Kitani** | Validity, empty credit | Test message |
| <img src="assets/icons/klavo-ai.png" width="20" height="20" alt=""> **Klavo AI** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/klokintegration-se.png" width="20" height="20" alt=""> **klokintegration.se** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/korouter.png" width="20" height="20" alt=""> **KoRouter** | Balance, spend, key limit, reset, expiry | Usage API |
| <img src="assets/icons/kosmik-compute.png" width="20" height="20" alt=""> **Kosmik Compute** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/kuae-cloud-coding-plan.png" width="20" height="20" alt=""> **KUAE Cloud Coding Plan** | Validity, empty credit | Test message |
| <img src="assets/icons/kunavo.png" width="20" height="20" alt=""> **Kunavo** | Balance, spend, monthly key limit, reset | Balance API |
| <img src="assets/icons/lithosai.png" width="20" height="20" alt=""> **LithosAI** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/llmtr.png" width="20" height="20" alt=""> **LLMTR** | Validity, empty credit | Test message |
| <img src="assets/icons/logits.png" width="20" height="20" alt=""> **Logits** | Validity, empty credit | Test message |
| <img src="assets/icons/longcat.png" width="20" height="20" alt=""> **LongCat** | Validity, empty credit | Test message |
| <img src="assets/icons/lowrouter.png" width="20" height="20" alt=""> **LowRouter** | Validity, empty credit | Test message |
| <img src="assets/icons/lucidquery.png" width="20" height="20" alt=""> **LucidQuery** | Validity, empty credit | Test message |
| <img src="assets/icons/lyceum.png" width="20" height="20" alt=""> **Lyceum** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/meganova.png" width="20" height="20" alt=""> **Meganova** | Validity, empty credit | Test message |
| <img src="assets/icons/melious.png" width="20" height="20" alt=""> **Melious** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/meragpt.png" width="20" height="20" alt=""> **meraGPT** | Validity, empty credit | Test message |
| <img src="assets/icons/merge-gateway.png" width="20" height="20" alt=""> **Merge Gateway** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/meta.png" width="20" height="20" alt=""> **Meta** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/minimax-china.png" width="20" height="20" alt=""> **MiniMax (China)** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/mixlayer.png" width="20" height="20" alt=""> **Mixlayer** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/moark.png" width="20" height="20" alt=""> **Moark** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/modal.png" width="20" height="20" alt=""> **Modal** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/model-oracle-ai.png" width="20" height="20" alt=""> **Model Oracle AI** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/modelis.png" width="20" height="20" alt=""> **Modelis** | Spend, key limit, expiry | Token info API; test message for an unlimited key |
| <img src="assets/icons/modelscope.png" width="20" height="20" alt=""> **ModelScope** | Validity, empty credit | Test message |
| <img src="assets/icons/modular.png" width="20" height="20" alt=""> **Modular** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/moneo.png" width="20" height="20" alt=""> **Moneo** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/moonshot-ai-china.png" width="20" height="20" alt=""> **Moonshot AI (China)** | Balance in yuan | Balance API |
| <img src="assets/icons/morph.png" width="20" height="20" alt=""> **Morph** | Validity, empty credit | Test message |
| <img src="assets/icons/munito-ai.png" width="20" height="20" alt=""> **Munito AI** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/munito-ai-eu.png" width="20" height="20" alt=""> **Munito AI (EU)** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/nan.png" width="20" height="20" alt=""> **NaN** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/nanogpt.png" width="20" height="20" alt=""> **NanoGPT** | Balance | Balance API; test message when the balance is empty |
| <img src="assets/icons/near-ai-cloud.png" width="20" height="20" alt=""> **NEAR AI Cloud** | Validity, empty credit | Test message |
| <img src="assets/icons/nebius-token-factory.png" width="20" height="20" alt=""> **Nebius Token Factory** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/neuralwatt.png" width="20" height="20" alt=""> **Neuralwatt** | Balance, spend, end of the billing period | Quota API; test message for a subscription |
| <img src="assets/icons/nodecode.png" width="20" height="20" alt=""> **Nodecode** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/nokeep.png" width="20" height="20" alt=""> **nokeep** | Validity, empty credit | Test message |
| <img src="assets/icons/nova.png" width="20" height="20" alt=""> **Nova** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/oathbreaker-ai.png" width="20" height="20" alt=""> **Oathbreaker AI** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/obscurify-ai.png" width="20" height="20" alt=""> **Obscurify.ai** | Validity, empty credit | Test message |
| <img src="assets/icons/oci-generative-ai.png" width="20" height="20" alt=""> **OCI Generative AI** | Validity, empty credit | Test message |
| <img src="assets/icons/ofox.png" width="20" height="20" alt=""> **Ofox** | Balance, spend | Balance API |
| <img src="assets/icons/opencode-go.png" width="20" height="20" alt=""> **OpenCode Go** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/openreason.png" width="20" height="20" alt=""> **OpenReason** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/opper.png" width="20" height="20" alt=""> **Opper** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/orcarouter.png" width="20" height="20" alt=""> **OrcaRouter** | Spend, key limit, expiry | Token info API; test message for an unlimited key |
| <img src="assets/icons/outer-labs.png" width="20" height="20" alt=""> **Outer Labs** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/ovhcloud-ai-endpoints.png" width="20" height="20" alt=""> **OVHcloud AI Endpoints** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/paraloncloud.png" width="20" height="20" alt=""> **ParalonCloud** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/pareto-by-unbiased.svg" width="20" height="20" alt=""> **Pareto by Unbiased** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/pareto-inference.png" width="20" height="20" alt=""> **Pareto Inference** | Balance, spend this month | Balance API |
| <img src="assets/icons/pendra.png" width="20" height="20" alt=""> **Pendra** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/phala.png" width="20" height="20" alt=""> **Phala** | Validity, empty credit | Test message |
| <img src="assets/icons/pioneer.png" width="20" height="20" alt=""> **Pioneer** | Validity, empty credit | Test message |
| <img src="assets/icons/poolside.png" width="20" height="20" alt=""> **Poolside** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/powerspring.png" width="20" height="20" alt=""> **Powerspring** | Balance in euros | Balance API |
| <img src="assets/icons/primalabs.png" width="20" height="20" alt=""> **PrimaLabs** | Balance, spend | Credits API |
| <img src="assets/icons/prime-inference.png" width="20" height="20" alt=""> **Prime Inference** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/proxystacks-relay.png" width="20" height="20" alt=""> **ProxyStacks Relay** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/qihang.png" width="20" height="20" alt=""> **QiHang** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/qiniu.png" width="20" height="20" alt=""> **Qiniu** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/rayline.png" width="20" height="20" alt=""> **Rayline** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/reflection.png" width="20" height="20" alt=""> **Reflection** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/requesty.png" width="20" height="20" alt=""> **Requesty** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/respan.png" width="20" height="20" alt=""> **Respan** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/routing-run.png" width="20" height="20" alt=""> **routing.run** | Validity, empty credit | Test message |
| <img src="assets/icons/ruapi.png" width="20" height="20" alt=""> **RuAPI** | Spend, key limit, expiry | Token info API; test message for an unlimited key |
| <img src="assets/icons/runcrate.png" width="20" height="20" alt=""> **Runcrate** | Balance | Balance API |
| <img src="assets/icons/sagg.svg" width="20" height="20" alt=""> **SAGG** | Validity, empty credit | Test message |
| <img src="assets/icons/sakana-ai.png" width="20" height="20" alt=""> **Sakana AI** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/sambanova.png" width="20" height="20" alt=""> **SambaNova** | Validity, empty credit | Test message |
| <img src="assets/icons/sarvam-ai.png" width="20" height="20" alt=""> **Sarvam AI** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/saygm.png" width="20" height="20" alt=""> **SayGM** | Balance | Credits API |
| <img src="assets/icons/scaleway.png" width="20" height="20" alt=""> **Scaleway** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/scnet-token-plan.png" width="20" height="20" alt=""> **SCNet Token Plan** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/scx-ai.png" width="20" height="20" alt=""> **SCX.ai** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/sensenova-china.png" width="20" height="20" alt=""> **SenseNova (China)** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/siliconflow.png" width="20" height="20" alt=""> **SiliconFlow** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/siliconflow-china.png" width="20" height="20" alt=""> **SiliconFlow (China)** | Balance in yuan | Balance API |
| <img src="assets/icons/sokkan-router.png" width="20" height="20" alt=""> **SOKKAN Router** | Validity, empty credit | Test message |
| <img src="assets/icons/sparrowcodes.png" width="20" height="20" alt=""> **SparrowCodes** | Validity, empty credit | Test message |
| <img src="assets/icons/stackit.png" width="20" height="20" alt=""> **STACKIT** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/standard-compute.png" width="20" height="20" alt=""> **Standard Compute** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/steadyrouter.png" width="20" height="20" alt=""> **SteadyRouter** | Spend, key limit, expiry | Billing API; test message for an unlimited key |
| <img src="assets/icons/stepfun-china.png" width="20" height="20" alt=""> **StepFun (China)** | Balance in yuan | Balance API |
| <img src="assets/icons/stepfun-global.png" width="20" height="20" alt=""> **StepFun (Global)** | Balance | Balance API |
| <img src="assets/icons/stepfun-step-plan-china.png" width="20" height="20" alt=""> **StepFun Step Plan (China)** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/stepfun-step-plan-global.png" width="20" height="20" alt=""> **StepFun Step Plan (Global)** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/stepping-stone-ag.png" width="20" height="20" alt=""> **stepping stone AG** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/subconscious.png" width="20" height="20" alt=""> **Subconscious** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/submodel.png" width="20" height="20" alt=""> **submodel** | Validity, empty credit | Test message |
| <img src="assets/icons/subq.png" width="20" height="20" alt=""> **SubQ** | Validity, empty credit | Test message |
| <img src="assets/icons/superbot.png" width="20" height="20" alt=""> **superbot** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/synthetic.png" width="20" height="20" alt=""> **Synthetic** | Allowance left, reset | Usage API |
| <img src="assets/icons/synthorai.svg" width="20" height="20" alt=""> **Synthorai** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/teamorouter.png" width="20" height="20" alt=""> **TeamoRouter** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/teapot-router.png" width="20" height="20" alt=""> **Teapot Router** | Spend, key limit, expiry | Token info API; test message for an unlimited key |
| <img src="assets/icons/tencent-coding-plan-china.png" width="20" height="20" alt=""> **Tencent Coding Plan (China)** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/tencent-token-plan.png" width="20" height="20" alt=""> **Tencent Token Plan** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/tencent-token-plan-international.png" width="20" height="20" alt=""> **Tencent Token Plan (International)** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/tencent-tokenhub.png" width="20" height="20" alt=""> **Tencent TokenHub** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/tensorx.png" width="20" height="20" alt=""> **TensorX** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/tenstorrent.png" width="20" height="20" alt=""> **Tenstorrent** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/therouter.png" width="20" height="20" alt=""> **TheRouter** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/tinfoil.png" width="20" height="20" alt=""> **Tinfoil** | Validity, empty credit | Test message |
| <img src="assets/icons/toapis.png" width="20" height="20" alt=""> **ToAPIs** | Spend, key limit, expiry | Token info API; test message for an unlimited key |
| <img src="assets/icons/tokengo.svg" width="20" height="20" alt=""> **TokenGo** | Spend, key limit, expiry | Token info API; test message for an unlimited key |
| <img src="assets/icons/tokenify.png" width="20" height="20" alt=""> **Tokenify** | Validity, empty credit | Test message |
| <img src="assets/icons/tokenlab.png" width="20" height="20" alt=""> **TokenLab** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/tokenwatt.png" width="20" height="20" alt=""> **TokenWatt** | Validity, empty credit | Test message |
| <img src="assets/icons/trustedrouter.png" width="20" height="20" alt=""> **TrustedRouter** | Validity, empty credit | Test message |
| <img src="assets/icons/trustedtokens.png" width="20" height="20" alt=""> **TrustedTokens** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/umans-ai.png" width="20" height="20" alt=""> **Umans AI** | Validity, empty credit | Test message |
| <img src="assets/icons/uncensuredai.png" width="20" height="20" alt=""> **UncensuredAI** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/unorouter.png" width="20" height="20" alt=""> **UnoRouter** | Spend, key limit, expiry | Token info API; test message for an unlimited key |
| <img src="assets/icons/unrestricted.png" width="20" height="20" alt=""> **Unrestricted** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/uplinkswitch.png" width="20" height="20" alt=""> **UplinkSwitch** | Balance | Credits API |
| <img src="assets/icons/upstage.png" width="20" height="20" alt=""> **Upstage** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/vancine.png" width="20" height="20" alt=""> **Vancine** | Spend, key limit, expiry | Token info API; test message for an unlimited key |
| <img src="assets/icons/verda.png" width="20" height="20" alt=""> **Verda** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/vivgrid.png" width="20" height="20" alt=""> **Vivgrid** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/volcengine-ark.png" width="20" height="20" alt=""> **Volcengine Ark** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/volcengine-ark-coding-plan.png" width="20" height="20" alt=""> **Volcengine Ark Coding Plan** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/vultr.png" width="20" height="20" alt=""> **Vultr** | Validity, empty credit | Test message |
| <img src="assets/icons/wafer.png" width="20" height="20" alt=""> **Wafer** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/wallaby.png" width="20" height="20" alt=""> **Wallaby** | Spend, key limit, expiry | Token info API; test message for an unlimited key |
| <img src="assets/icons/wally.png" width="20" height="20" alt=""> **Wally** | Validity, empty credit | Test message |
| <img src="assets/icons/watt-cloud.png" width="20" height="20" alt=""> **Watt Cloud** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/xiaomi-token-plan-china.png" width="20" height="20" alt=""> **Xiaomi Token Plan (China)** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/xiaomi-token-plan-europe.png" width="20" height="20" alt=""> **Xiaomi Token Plan (Europe)** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/xiaomi-token-plan-singapore.png" width="20" height="20" alt=""> **Xiaomi Token Plan (Singapore)** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/xpersona.png" width="20" height="20" alt=""> **Xpersona** | Validity, empty credit | Test message |
| <img src="assets/icons/xxapi.png" width="20" height="20" alt=""> **xxapi** | Spend, key limit, expiry | Token info API; test message for an unlimited key |
| <img src="assets/icons/z-ai-coding-plan.png" width="20" height="20" alt=""> **Z.AI Coding Plan** | Percent of the plan left, reset | Usage API |
| <img src="assets/icons/zeldoc.png" width="20" height="20" alt=""> **Zeldoc** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/zenifra.png" width="20" height="20" alt=""> **Zenifra** | Validity, empty credit | Test message |
| <img src="assets/icons/zenmux.png" width="20" height="20" alt=""> **ZenMux** | Validity, empty credit | Test message |
| <img src="assets/icons/zerogpu.png" width="20" height="20" alt=""> **ZeroGPU** | Validity, empty credit | Test message |
| <img src="assets/icons/zhipu-ai.png" width="20" height="20" alt=""> **Zhipu AI** | Validity, empty credit | Model list and test message |
| <img src="assets/icons/zhipu-ai-coding-plan.png" width="20" height="20" alt=""> **Zhipu AI Coding Plan** | Percent of the plan left, reset | Usage API |
| <img src="assets/icons/zro.png" width="20" height="20" alt=""> **Zro** | Validity, empty credit | Model list and test message |

</details>

<details>
<summary><b>Search, speech and memory</b> (6)</summary>

| Provider | What you see | How it is checked |
|---|---|---|
| <img src="assets/icons/context7.png" width="20" height="20" alt=""> **Context7** | Requests left, monthly reset | Usage API |
| <img src="assets/icons/elevenlabs.png" width="20" height="20" alt=""> **ElevenLabs** | Credits left, reset | Subscription API |
| <img src="assets/icons/exa.png" width="20" height="20" alt=""> **Exa** | Validity; balance for admin and service keys | Usage API and an empty search request (free) |
| <img src="assets/icons/firecrawl.png" width="20" height="20" alt=""> **Firecrawl** | Credits left, reset | Credit usage API |
| <img src="assets/icons/supermemory.png" width="20" height="20" alt=""> **Supermemory** | Balance, spend, plan credits, reset | Billing API |
| <img src="assets/icons/tavily.png" width="20" height="20" alt=""> **Tavily** | Credits left | Usage API |

</details>

Product names and logos belong to their owners. The plugin is not affiliated with these providers.

## Privacy

Each key is sent only to the provider it belongs to, over HTTPS. The plugin has no telemetry, no analytics and no server of its own.

**Network use**

- **Provider APIs.** Opening the panel, adding a key or pressing Refresh calls the APIs of the providers whose keys you added (see the tables above). You need an account with a provider to get its key.
- **Test messages.** Where a provider has no balance endpoint, the check sends a one-token chat request. It uses a free or cheap model, but on a paid account it can cost a fraction of a cent.
- **Provider icons.** Most icons in the panel load from Google's favicon service (`t3.gstatic.com`); the rest are built into the plugin or come from the provider's own site. Google can see which provider icons are requested, never your keys.
- **Claude sign-in.** For Claude Code Plan, "Authorize in browser" opens Claude's sign-in page (`platform.claude.com`) and exchanges the code you paste for a token.

**Access outside the vault**

- On macOS, if you add **Claude Code Plan** without the browser sign-in, the plugin runs the system `security` tool to read the login that Claude Code saved in your keychain. The token is used only to ask Anthropic for your plan limits and is not stored by the plugin. No other provider touches anything outside the vault.

**Storage**

- Keys are stored as plain text in `.obsidian/plugins/api-key-checker/data.json`. Treat that file as a secret: never commit it, and remember that vault sync may copy it to your other devices.

The plugin writes a key to the clipboard only when you click it, and it never reads the clipboard in the background.

## Development

```bash
npm install
npm run dev       # rebuild on every change
npm run build     # type-check and bundle to main.js
npm test          # run the checks against saved responses
npm run lint
```

`src/checker.ts` contains the provider checks and `src/main.ts` contains the interface. To add a provider with an OpenAI-compatible API:

1. Add a line to `src/compat.ts` with its API address, a cheap model and its site domain.
2. Save its icon to `assets/icons/`.
3. Add a row to a provider table in this README.
4. Run `npm test`.

A provider with its own API also needs a check function in `src/checker.ts` and a test.

## License

[MIT](LICENSE) © VenvStore
