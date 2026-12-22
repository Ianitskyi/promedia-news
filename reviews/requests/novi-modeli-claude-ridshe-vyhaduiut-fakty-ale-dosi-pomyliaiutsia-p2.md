---
kind: news
pass: 2
slug: novi-modeli-claude-ridshe-vyhaduiut-fakty-ale-dosi-pomyliaiutsia
sources:
  - https://artificialanalysis.ai/articles/claude-opus-5-6-and-sonnet-5-6
  - https://siliconangle.com/2026/12/21/anthropic-ships-claude-opus-5-6-and-sonnet-5-6-amid-backlash-over-its-pretraining-block/
  - https://www.notebookcheck.net/Claude-Opus-5-6-tops-an-independent-test-but-free-users-get-Sonnet.1485914.0.html
---
# Нові моделі Claude рідше вигадують факти, але досі помиляються

Одна з них уже доступна безплатно. Незалежний тест показав прогрес, але не в усьому.

Американська компанія Anthropic 21 грудня випустила дві нові моделі свого ШІ-помічника Claude — Opus 5.6 і Sonnet 5.6.

Sonnet 5.6 стала основною для тих, хто користується Claude безплатно, [повідомила компанія](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6). Opus 5.6 доступна [лише в платних планах](https://www.notebookcheck.net/Claude-Opus-5-6-tops-an-independent-test-but-free-users-get-Sonnet.1485914.0.html).

Для журналістів головне — точність. Її перевірила компанія Artificial Analysis, яка тестує моделі різних розробників. У тесті на знання фактів модель може відповісти або визнати, що не знає. ==Коли Sonnet 5.6 не дала правильної відповіді, у 35% випадків вона помилилася, а не визнала, що не знає.== У попередньої версії було 43%. В Opus цей показник знизився з 50% до 31%, [ідеться в огляді Artificial Analysis](https://artificialanalysis.ai/articles/claude-opus-5-6-and-sonnet-5-6). Правильно Sonnet 5.6 відповіла на 72% запитань, Opus 5.6 — на 76%. Моделі тестували на максимальних налаштуваннях. Тож факти після ШІ однаково треба перевіряти.

Прогрес є не в усьому. У тесті AA-Briefcase, де Artificial Analysis оцінює багатокрокову роботу з інформацією, обидві моделі поступилися своїм попередницям.

Anthropic розповідає і про сторонній тест, але не каже, хто його провів. Sonnet 5.6 перевірила 540 сторінок корпоративних документів і знайшла 94% навмисно доданих помилок, попередня версія — 65%.

Водночас Anthropic обмежила нові моделі. Частину запитів із біології, криптографії та кібербезпеки вони блокують або передають старішим версіям. Компанія визнає, що це може завадити й корисній роботі. Крім того, Opus 5.6 не допомагає досліджувати, як навчати нові мовні моделі з нуля: такі запити передають старішій версії. Чимало розробників і дослідників назвали це обмеження антиконкурентним, [пише SiliconANGLE](https://siliconangle.com/2026/12/21/anthropic-ships-claude-opus-5-6-and-sonnet-5-6-amid-backlash-over-its-pretraining-block/).

---

*Логотип Claude. Зображення: [Anthropic](https://www.anthropic.com/press-kit).*

*За матеріалами [Anthropic](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6), [Artificial Analysis](https://artificialanalysis.ai/articles/claude-opus-5-6-and-sonnet-5-6), [SiliconANGLE](https://siliconangle.com/2026/12/21/anthropic-ships-claude-opus-5-6-and-sonnet-5-6-amid-backlash-over-its-pretraining-block/) і [Notebookcheck](https://www.notebookcheck.net/Claude-Opus-5-6-tops-an-independent-test-but-free-users-get-Sonnet.1485914.0.html).*

*Цей текст згенеровано автоматично за технічним завданням ГО «ПроМедіа» (ProMedia) за допомогою Claude — продукту компанії Anthropic, про яку йдеться в новині. Рішення про публікацію ухвалює Андрій Яніцький.*

<!-- SOURCE-TEXTS -->
## ТЕКСТИ ДЖЕРЕЛ ДЛЯ ЗВІРКИ (не частина статті; стиль і правила до них не застосовуй)

### Джерело 1: https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6

ch planned the same garden in Claude Sheets, week by week. When users enter the week, the sheet updates to show the garden’s expected growth. Opus 5.6’s approach was more detailed and creative. A fictional neighborhood bakery needed a website that displayed its menu and allowed orders. Opus 5.6 built five different design directions, with a way to flip between them. From a Claude-generated whiteboard-style sketch, Opus 5.6 produced a working app prototype to help a community garden coordinate plans and watering. We asked Opus 5.6 to rethink 12 everyday controls in a user interface and make each one a pleasure to use. Everyday work with Sonnet 5.6 For everyday work that doesn’t require Opus 5.6’s level of intelligence, Sonnet 5.6 costs half as much per token on our API. Early testers have been impressed with Sonnet 5.6’s accuracy on repetitive tasks like checking inboxes or spreadsheets. In one evaluation, an external tester had it audit 540 pages of company documents, where it found 94% of planted errors, compared with just 65% for Sonnet 5.5. In a test of our own, we gave Sonnet 5.6 and Sonnet 5.5 a mock slide deck from a fictional investment bank, marked up with red-pen corrections, including arrows pointing to desired edits. The models were asked to make the changes they saw on the screen. Sonnet 5.6 got all 1,048 edits correct; Sonnet 5.5 missed 44 of them, often because it put a row or bullet in the wrong pla
gthen some of these protections in light of its capabilities). These safeguards cover biology, cybersecurity, a narrow slice of AI research (LLM pretraining, not everyday coding or machine learning), and cryptography; in most cases, the safeguards will redirect certain requests to an earlier model. At present, the safeguards are conservative, and we know they might prevent some users from doing valuable work. We would rather start too strict, and narrow the safeguards as we reduce false positives over time, than risk harm from our models being misused. In our automated behavioral audit, Opus 5.6 and Sonnet 5.6 matched or improved on ou


### Джерело 2: https://artificialanalysis.ai/articles/claude-opus-5-6-and-sonnet-5-6

Artificial Analysis K
All articles
December 21, 2026
Claude Opus 5.6 takes the #1 spot on the Artificial Analysis Intelligence Index at less than half the Cost per Task of Fable 5.2
See model page
Anthropic has released Claude Opus 5.6 and Claude Sonnet 5.6, with Opus 5.6 taking the #1 spot on the Artificial Analysis Intelligence Index at less than half the Cost per Task versus Fable 5.2
Claude Opus 5.6 (max) scores 65 on the Intelligence Index, up 3 points from the previous top-scorer Fable 5.2 and up 10 points from Opus 5.5. It is strong at every effort level: Opus 5.6 (low) scores higher than Opus 5.5 (max) (59 vs. 55).
Key takeaways:
➤ Claude Opus 5.6 leads 3 of 9 evaluations in the Intelligence Index, setting new highs in coding: At max effort, Opus 5.6 sets the highest scores on Terminal-Bench 4.1 (73%, beating Kimi K3.1 Pro at 68%), FrontierCode-AA 2.0 (51%, beating Claude Fable 5.2 at 49%), and AutomationBench-AA (92%, beating Gemini 4 Neon at 89%). It also gains 19 points over Opus 5.5 on Terminal-Bench-Science and gains 10 points over Opus 5.5 on FrontierPhysics, though GPT-6.3 Astra still leads both
➤ Opus 5.6 delivers Fable 5.2 intelligence at ~10% of the Cost per Task: Opus 5.6 (xhigh) scores level with Fable 5.2 (max) at ~10% of its Cost per Task ($3.35 vs $32.63). Additionally, Opus 5.6 (low) scores 4 points ahead of Opus 5.5 (max) at ~12% of its Cost per Task ($1.42 vs $12.22). Sonnet 5.6 (xhigh) scores 2 points ahead of Opus 5.5 (max) at ~23% of its Cost per Task ($2.80 vs $12.22). List prices are unchanged; the savings come from using fewer tokens per task
➤ Less progress in agentic knowledge work: Both models score below their predecessors on AA-Briefcase, and with mixed results on GDP.pdf. Opus 5.6 reaches 1758 Elo on AA-Briefcase, behind Opus 5.5 (1789) and outside its confidence interval. Sonnet 5.6 reaches 1732 Elo, behind Sonnet 5.5 (1804). On GDP.pdf, Opus 5.6 reaches 42% all-pass against 39% for Opus 5.5, and Sonnet 5.6 sees 39% vs 44% for Sonnet 5.5
Key model details:
➤ Context window: 1 million token context with image and text input support, unchanged from Opus 5.5/Sonnet 5.5
➤ Pricing: Unchanged from the 5.5 models, with Opus 5.6 at $4/$20 per 1M input/output tokens and cache read/write at $0.20/$5 for the 5 minute TTL. Sonnet 5.6 sits at $2/$10, with cache read/write at $0.10/$2.50
➤ Effort levels: Five levels (low, medium, high, xhigh, and max). Intelligence Index evaluations were run at all five with Anthropic's default fallback enabled
Artificial Analysis Intelligence Index, and Intelligence Index vs. Cost per Task by model release
All five effort levels of Claude Opus 5.6 sit on the Intelligence vs Cost per Task frontier. Opus 5.6 (xhigh) is level on intelligence with Claude Fable 5.2 (max), at a tenth of the Cost per Task. Opus 5.6 (xhigh) is also 1 point ahead on intelligence versus GPT-6.3 Astra (max), at less than half the Cost per Task. Sonnet 5.6 (high) sits on the frontier, at 54 for $1.40, but at lower effort levels is overshadowed by GPT-6.2 Sol, and at higher levels is overshadowed by Opus 5.6
Intelligence Index vs. Cost per Task
Claude Opus 5.6's largest gains over Opus 5.5 in Intelligence Index v5.1 are in science, coding and agentic automation
On FrontierPhysics, a new physics research benchmark from BenchFlow, it scores 34%, up 10 points from Opus 5.5 (max, 24%)
On Terminal-Bench-Science it scores 78%, up 19 points from Opus 5.5 (max, 59%), but behind GPT-6.3 Astra (83%)
On Terminal-Bench 4.1 it scores 73%, up 14 points from Opus 5.5 (max, 59%)
On AutomationBench-AA, our run of Zapier's benchmark for SaaS workflows, it scores 92%, up 27 points from Opus 5.5 (max, 65%)
FrontierPhysics, Terminal-Bench-Science 0.1, Terminal-Bench 4.1 and AutomationBench-AA scores
In Claude Code, Opus 5.6 (max) scores 60 on the Artificial Analysis Coding Agent Index, ahead of Gemini 4 Neon (xhigh) in Antigravity CLI at 59 and 2 points above Opus 5.5 (max). Claude Sonnet 5.6 (max) scores 57, 1 point above Sonnet 5.5 (max)
Artificial Analysis Coding Agent Index
Claude Opus 5.6 and Sonnet 5.6 both recall more and hallucinate less compared to their predecessors. On AA-Omniscience, our proprietary evaluation for factual recall, Opus 5.6 (max) has a hallucination rate of 31%, down 19 points from Opus 5.5 (max, 50%). Sonnet 5.6 (max) scores 35%, down 8 points from Sonnet 5.5 (max, 43%). Accuracy also rises, to 76% for Opus 5.6 (up 10 points from Opus 5.5) and 72% for Sonnet 5.6 (up 21 points from Sonnet 5.5)
AA-Omniscience Accuracy and Hallucination Rate
Breakdown of the individual evaluations in the Artificial Analysis Intelligence Index v5.1
Intelligence Index v5.1 evaluations breakdown
Compare Claude Opus 5.6 and Claude Sonnet 5.6 with other leading models at
Read the latest
AA-InboxBench: can a model handle a busy inbox consistently?
AA-InboxBench gives a model ten minutes to respond to a busy day’s worth of messages across email, chat, texts and voicemail. We run each scenario three times to measure how well models can consistently manage an inbox.
December 21, 2026
SubQ Savant 1.5 scores 51 on the Coding Agent Index
SubQ Savant 1.5 scores 51 on the Artificial Analysis Coding Agent Index, placing it on the Pareto frontier for score vs. Cost per Task
December 21, 2026
Kimi K3.2 Flash scores 43 on the Artificial Analysis Intelligence Index, showing performance levels equivalent to GPT-6.3 Astra on agentic knowledge work
Kimi K3.2 Flash scores level with Kimi K3.1 Pro (43) and MiniMax-M4 (max, 43), 5 points ahead of DeepSeek V4.1 Flash 1214 (max, 38)
December 21, 2026

### Джерело 3: https://siliconangle.com/2026/12/21/anthropic-ships-claude-opus-5-6-and-sonnet-5-6-amid-backlash-over-its-pretraining-block/

UPDATED 17:30 EST / DECEMBER 21 2026
AI
Anthropic ships Claude Opus 5.6 and Sonnet 5.6 amid backlash over its pretraining block
by Duncan Riley
Artificial intelligence model developer Anthropic PBC today released Claude Opus 5.6 and Claude Sonnet 5.6 , updated versions of its high-end and midsized large language models.
Anthropic is pitching the new models at coding, analysis and design work. According to the company, the general release of Opus 5.6 was held back until its safeguards could be strengthened. Opus 5.6 also arrives with a block on pretraining research that has drawn a backlash since it was announced last week.
Among the improvements Opus 5.6 brings over Opus 5.5 are better vision and spatial awareness, stronger front-end web development and more accurate reading of dense charts and documents. Although it was not trained as an image or video model, Opus 5.6 can create both by writing code.
On FrontierCode 2.0, a coding benchmark, Opus 5.6 scored 57.6%, ahead of 44.1% for OpenAI Group PBC’s GPT-6.3 Astra and 46.2% for Google LLC’s Gemini 4 Neon. A score of 73% on the Terminal-Bench 4.1 agentic coding test also put it in front of GPT-6.3 Astra, which scored 67.3%. At high effort, according to Anthropic, Opus 5.6 matches Astra’s best result on the Artificial Analysis Intelligence Index for about a third of the cost.
Sonnet 5.6, now the default model for users on Claude’s free plan, is described by Anthropic as more dependable on high-volume work. Sonnet 5.5 managed 15% on FrontierCode 2.0 at medium effort, where the new midsize model reached 47%.
Both models support Claude 3D Builds, a new artifact type for designing 3D models that can be refined before being exported for building or 3D printing. The pair are also rolling out in Claude Duet, the proactive AI agent Anthropic took out of research preview this month .
Without safeguards, Opus 5.6 meets the CB-2 threshold in Anthropic’s Responsible Scaling Policy, which covers providing scarce expertise toward a novel chemical or biological weapon. Users are notified when biology requests that trip the company’s classifiers are redirected to older models. A new classifier now handles most research in cryptography, number theory, complexity theory and quantum algorithms, passing those requests to Opus 5.5 or Sonnet 5.5.
The most contentious of the new safeguards applies to Opus 5.6 alone. Designed to block research on pretraining large language models, a separate classifier routes work on pretraining data, tokenizers, architectures, optimizers and scaling to Opus 5.5. Anthropic expects the classifier to affect fewer than 0.1% of sessions. Fine-tuning and traditional machine learning research are not meant to be caught by it.
Developers and researchers have led the criticism since Anthropic co-founder Sam McCandlish announced the block on Friday . Many have called it anticompetitive. Some have also pointed out that Anthropic’s own researchers are not subject to it. Replying to McCandlish on X, Hugging Face Inc. Chief Executive Clément Delangue called the move “a very bad decision that makes the world much more unsafe,” arguing that it speeds up the concentration of extreme power and capabilities in fewer hands.
Anthropic acknowledged the criticism in today’s announcement but said it continues to believe that blocking external pretraining research is the right call. In response to arguments that its own research should face limits as well, the company pointed to its decision to delay its own next major pretraining run by at least six weeks.
Pricing is unchanged from the previous generation, at $4 per million input tokens and $20 per million output tokens for Opus 5.6 and $2 and $10 for Sonnet 5.6. Both models are available on the Claude Platform and through Amazon Web Services Inc., Google Cloud and Microsoft Foundry, as well as in the Claude apps on all paid plans. A faster mode for Opus 5.6 is offered on Google Cloud at double the standard rates.
Image: Anthropic
A message from John Furrier, co-founder of SiliconANGLE:
Support our mission to keep content open and free by engaging with theCUBE community. Join theCUBE’s Alumni Trust Network , where technology leaders connect, share intelligence and create opportunities.
15M+ viewers of theCUBE videos , powering conversations across AI, cloud, cybersecurity and more
11.4k+ theCUBE alumni — Connect with more than 11,400 tech and business leaders shaping the future through a unique trusted-based network
Are you an AWS customer? Support SiliconANGLE financially by buying your AWS services from our Marketplace portal page and links: https://siliconangle.com/aws-marketplace/
About SiliconANGLE Media
SiliconANGLE Media is a recognized leader in digital media innovation, uniting breakthrough technology, strategic insights and real-time audience engagement. As the parent company of SiliconANGLE , theCUBE Network , theCUBE Research , CUBE365 , theCUBE AI and theCUBE SuperStudios — with flagship locations in Silicon Valley and the New York Stock Exchange — SiliconANGLE Media operates at the intersection of media, technology and AI.
Founded by tech visionaries John Furrier and Dave Vellante, SiliconANGLE Media has built a dynamic ecosystem of industry-leading digital media brands that reach 15+ million elite tech professionals. Our new proprietary theCUBE AI Video Cloud is breaking ground in audience interaction, leveraging theCUBEai.com neural network to help technology companies make data-driven decisions and stay at the forefront of industry conversations.
LATEST STORIES
AutoInference outlines plan to turn Canada into the world's AI token factory, starting with TokCAN
Post-quantum cryptography needs an AI stress test, Forcepoint X-Labs report argues
Swedish startup XIOS/3 gets €12M in backing to reimagine vibe coding outputs
The outcome era of AI belongs to the specialists: 10 vertical AI companies to know
Agent harness developer Earendil raises $25M in seed funding
Meta's Muse agents can now talk to other Muse Agents and collaborate on shared goals
LATEST STORIES
AutoInference outlines plan to turn Canada into the world's AI token factory, starting with TokCAN
INFRA - BY MIKE WHEATLEY . 3 MINUTES AGO
Post-quantum cryptography needs an AI stress test, Forcepoint X-Labs report argues
SECURITY - BY DUNCAN RILEY . 3 MINUTES AGO
Swedish startup XIOS/3 gets €12M in backing to reimagine vibe coding outputs
AI - BY MIKE WHEATLEY . 2 HOURS AGO
The outcome era of AI belongs to the specialists: 10 vertical AI companies to know
AI - BY ZEUS KERRAVALA . 8 HOURS AGO
Agent harness developer Earendil raises $25M in seed funding
AI - BY MARIA DEUTSCHER . 11 HOURS AGO
Meta's Muse agents can now talk to other Muse Agents and collaborate on shared goals
AI - BY MIKE WHEATLEY . 11 HOURS AGO

### Джерело 4: https://www.notebookcheck.net/Claude-Opus-5-6-tops-an-independent-test-but-free-users-get-Sonnet.1485914.0.html

Anthropic released two new models on December 21. Claude Opus 5.6 is included in every paid Claude plan at no extra cost, while free accounts now use Sonnet 5.6 by default. In its announcement , Anthropic says both models are a clear improvement over the 5.5 generation. It also says that some requests on sensitive topics will be redirected to older models.
Which plan includes which model
Anthropic's pricing page lists Opus for Pro, Max and Ultra but not for Free. Pro costs $20 per month, or $17 per month with annual billing. Free users have access to Sonnet and Haiku. The previous version, Opus 5.5 , was also limited to paid plans. Pro is also the minimum for Claude 3D Builds, a new beta feature that turns a written description of an object into a 3D model, which you can refine and export for 3D printing.
What the independent test shows
Many of the published benchmark results come from Anthropic itself. Artificial Analysis , a company that runs its own model tests, gives Opus 5.6 a score of 65 on its Intelligence Index at the highest effort level. That is the top score, 10 points above Opus 5.5. Sonnet 5.6 reaches 59, which also puts it ahead of the old Opus. On a factual recall test, the hallucination rate of Opus dropped from 50 percent to 31 percent at the highest effort level. You should still check important facts yourself. Office-style tasks are the exception. On AA-Briefcase, which measures multistep knowledge work, both new models score lower than their predecessors.
Topics that are redirected to an older model
Anthropic has tightened its safeguards for this release. When the system flags a biology request in Opus 5.6, the older Opus 5 answers it. Flagged requests about cryptography and some areas of advanced math go to Opus 5.5, as does research on pretraining large language models. Sonnet 5.6 redirects flagged requests to Sonnet 5.5 and does not have the pretraining filter. Claude shows a notice when this happens. Anthropic says the filters will also block some harmless work and that it would "rather start too strict" and narrow them over time. In early December, Anthropic and OpenAI confirmed weaknesses in encryption that their models had helped find. The limits on AI research have drawn criticism, although Anthropic estimates that they affect fewer than 0.1 percent of sessions. Hugging Face CEO Clément Delangue called them "a very bad decision," according to Quartz .
What to check before you switch
The model menu below the text box shows which model and effort level you are using. A low effort level is often enough for simple tasks. This matters most in Claude Code, where Anthropic says Sonnet 5.6 costs around 10 percent more than Sonnet 5.5 at default settings because it is more thorough. Many existing subscribers can test the new models with double usage limits until January 3. API prices have not changed. Opus 5.6 costs $4 per million input tokens and $20 per million output tokens, and Sonnet 5.6 costs half as much.
Source(s)
Anthropic , Claude , Artificial Analysis , Quartz
Previous article
Affordable electric pickup truck with no touchscreen enters production in the US
Next article
Insta360 Luna Ultra update: Free Leica portrait mode, but ads for Premium?
Add as a preferred source on Google
Could not open connection to Notebookchat static version load dynamic
Loading Comments
Comment on this article
Related Articles
Editor of the original article : Steffen Zahn - Tech Writer - 535 articles published on Notebookcheck since 2026
I write about IT security and artificial intelligence. Cybersecurity is one of my regular topics, among others for Golem.de. At Notebookcheck, my focus is on practical AI for everyday users. I have worked hands-on with AI for years, most recently with a focus on AI agents and their use in everyday work, and I test tools and models myself rather than just reading about them.
contact me via: Website
> Expert reviews and news on laptops, smartphones and tech innovations > News > News Archive > Newsarchive 2026 12 > Claude Opus 5.6 tops an independent test, but free users get Sonnet
Steffen Zahn, 2026-12-22 (Update: 2026-12-22)