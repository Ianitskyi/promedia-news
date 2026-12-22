---
kind: news
pass: 1
slug: novi-modeli-claude-ridshe-vyhaduiut-fakty-ale-dosi-pomyliaiutsia
sources:
  - https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6
  - https://artificialanalysis.ai/articles/claude-opus-5-6-and-sonnet-5-6
  - https://artificialanalysis.ai/articles/aa-omniscience-knowledge-hallucination-benchmark
  - https://siliconangle.com/2026/12/21/anthropic-ships-claude-opus-5-6-and-sonnet-5-6-amid-backlash-over-its-pretraining-block/
  - https://www.notebookcheck.net/Claude-Opus-5-6-tops-an-independent-test-but-free-users-get-Sonnet.1485914.0.html
---
# Нові моделі Claude рідше вигадують факти, але досі помиляються

Одна з них уже доступна безплатно. Незалежний тест показав прогрес, але не в усьому.

Американська компанія Anthropic 21 грудня випустила дві нові моделі свого ШІ-помічника Claude — Opus 5.6 і Sonnet 5.6.

Sonnet 5.6 стала основною для тих, хто користується Claude безплатно, [повідомила компанія](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6). Opus 5.6 доступна [лише за передплатою](https://www.notebookcheck.net/Claude-Opus-5-6-tops-an-independent-test-but-free-users-get-Sonnet.1485914.0.html).

Для журналістів головне — точність. Її перевірила компанія Artificial Analysis, яка тестує моделі різних розробників. ==Коли Sonnet 5.6 не дала правильної відповіді, у 35% випадків вона помилилася, замість визнати, що не знає.== У попередньої версії було 43%. В Opus цей показник знизився з 50% до 31%, [ідеться в огляді Artificial Analysis](https://artificialanalysis.ai/articles/claude-opus-5-6-and-sonnet-5-6). Правильно Sonnet 5.6 відповіла на 72% запитань, Opus 5.6 — на 76%. Моделі тестували на максимальних налаштуваннях. Тож факти після ШІ однаково треба перевіряти.

Прогрес є не в усьому. У тесті Artificial Analysis на складні офісні завдання обидві моделі поступилися своїм попередницям.

Anthropic наводить і приклад стороннього тестувальника, якого не називає. Sonnet 5.6 перевірила 540 сторінок документів компанії та знайшла 94% навмисно доданих помилок, попередня версія — 65%.

Водночас Anthropic обмежила нові моделі. Частину запитів із біології, криптографії та кібербезпеки вони блокують або передають старішим версіям. Компанія визнає, що це може завадити й корисній роботі. Найбільше критики викликало те, що Opus 5.6 не допомагає досліджувати, як навчати нові мовні моделі з нуля. Очільник платформи для розробників ШІ Hugging Face **Клеман Деланг** вважає, що так можливості ШІ зосереджуються в руках небагатьох, [пише SiliconANGLE](https://siliconangle.com/2026/12/21/anthropic-ships-claude-opus-5-6-and-sonnet-5-6-amid-backlash-over-its-pretraining-block/).

---

*Логотип Claude. Зображення: [Anthropic](https://www.anthropic.com/press-kit).*

*За матеріалами [Anthropic](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6), [Artificial Analysis](https://artificialanalysis.ai/articles/claude-opus-5-6-and-sonnet-5-6), [SiliconANGLE](https://siliconangle.com/2026/12/21/anthropic-ships-claude-opus-5-6-and-sonnet-5-6-amid-backlash-over-its-pretraining-block/) і [Notebookcheck](https://www.notebookcheck.net/Claude-Opus-5-6-tops-an-independent-test-but-free-users-get-Sonnet.1485914.0.html).*

*Цей текст згенеровано автоматично за технічним завданням ГО «ПроМедіа» (ProMedia) за допомогою Claude — продукту компанії Anthropic, про яку йдеться в новині. Рішення про публікацію ухвалює Андрій Яніцький.*

<!-- SOURCE-TEXTS -->
## ТЕКСТИ ДЖЕРЕЛ ДЛЯ ЗВІРКИ (не частина статті; стиль і правила до них не застосовуй)

### Джерело 1: https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6

We’re launching Opus 5.6 and Sonnet 5.6: two much more intelligent models for coding, analysis, and design, with strong safeguards in high-risk areas.
Claude Opus 5.6 is a substantial improvement on Claude Opus 5.5 and is available at the same price. It’s more conscientious than Opus 5.5, reading sources deeply and doing more to check its work. It shows particular improvements in vision and spatial awareness, making it much better than Opus 5.5 at building simulations and visualizations, assisting in front-end web work, reading dense charts and documents, producing 3D models, and creating its own images and videos.
Claude Sonnet 5.6 also shows greatly improved intelligence compared with Claude Sonnet 5.5 and is priced the same per token. It’s more dependable on high-volume work. In everyday conversation, early testers have found its responses clearer and easier to read than those of Sonnet 5.5. We’ve made it the new default model on our Free plan on claude.ai , bringing near-frontier intelligence to all Claude accounts.
Both models are rolling out in Claude Duet , our proactive agent for everyday work, and their improved spatial skills contribute to Claude 3D Builds , a new type of artifact where Claude can easily create and refine 3D models from user instructions.
For the holidays, we’re increasing usage limits up to 2x for customers on eligible paid plans from December 21 to January 3. See the Availability section for more details.
We have implemented a series of strong safeguards for Opus 5.6 and Sonnet 5.6 to prevent misuse in areas that present the highest risk (and we held back the general release of Opus 5.6 to strengthen some of these protections in light of its capabilities). These safeguards cover biology, cybersecurity, a narrow slice of AI research (LLM pretraining, not everyday coding or machine learning), and cryptography; in most cases, the safeguards will redirect certain requests to an earlier model. At present, the safeguards are conservative, and we know they might prevent some users from doing valuable work. We would rather start too strict, and narrow the safeguards as we reduce false positives over time, than risk harm from our models being misused.
In our automated behavioral audit, Opus 5.6 and Sonnet 5.6 matched or improved on our recent models on most measures of misaligned behavior. Our full range of prerelease safety and alignment tests is reported in the Claude Opus 5.6 and Claude Sonnet 5.6 System Card . In addition, we have updated Claude’s constitution , the document that describes our vision for the models’ behavior.
Benchmarks
The table below shows how Claude Opus 5.6 and Claude Sonnet 5.6 compare with their predecessors and with other models in the industry:
Latest Opus 5.6 Sonnet 5.6
Latest Opus 5.6 Sonnet 5.6
Opus 5.6 Sonnet 5.6 GPT-6.3 Astra Gemini 4 Neon Gemini Helium
Agentic coding FrontierCode 2.0 Main
Agentic coding FrontierCode 2.0 Main 57.6% Xhigh effort 52.1% Xhigh effort 44.1% 46.2% High effort 37.0%
Agentic coding Terminal-Bench 4.1
Agentic coding Terminal-Bench 4.1 73.0% 67.9% 67.3% 65.2% 60.0%
Agentic scientific research Terminal-Bench-Science 0.1
Agentic scientific research Terminal-Bench-Science 0.1 79.3% 74.9% 78.9% 70.5% 61.0%
Legal work Harvey LAB 2.0 (Elo)
Legal work Harvey LAB 2.0 (Elo) 2219 2109 1996 1719 –
General intelligence AA Intelligence Index v5.1
General intelligence AA Intelligence Index v5.1 65 59 61 59 55
Business workflows AutomationBench 1.5
Business workflows AutomationBench 1.5 63.0% 50.0% 45.0% 71.0% 52.0%
Healthcare HealthBench Professional (AA, raw)
Healthcare HealthBench Professional (AA, raw) 76.7% 76.1% 72.0% 75.1% –
Visual reasoning BenchCAD 2.1 (with tools)
Visual reasoning BenchCAD 2.1 (with tools) 91.4% 82.0% – – –
Robotics RoboDojo Sim †
Robotics RoboDojo Sim † 82.2% 59.6% 75.5% 44.2% –
Cybersecurity CVE Rediscovery ‡
Cybersecurity CVE Rediscovery ‡ 91.2% 85.6% – – –
Computational materials science Internal benchmark
Computational materials science Internal benchmark 56.6 45.5 – – –
Unless otherwise noted, scores are at each model’s highest effort setting where reported. For more information, see the system card . † RoboDojo Sim: All scores are from our own runs. See the system card for methodology and setup differences. ‡ CVE Rediscovery: An internal evaluation run with cyber and bio safeguards off.
Opus 5.6 Opus 5.5 Fable 5.2 GPT-6.3 Astra Gemini 4 Neon
Agentic coding FrontierCode 2.0 Main
Agentic coding FrontierCode 2.0 Main 57.6% Xhigh effort 47.3% 50.2% Xhigh effort 44.1% 46.2% High effort
Agentic coding Terminal-Bench 4.1
Agentic coding Terminal-Bench 4.1 73.0% 69.2% 68.0% 67.3% 65.2%
Agentic scientific research Terminal-Bench-Science 0.1
Agentic scientific research Terminal-Bench-Science 0.1 79.3% 58.7% 74.6% 78.9% 70.5%
Legal work Harvey LAB 2.0 (Elo)
Legal work Harvey LAB 2.0 (Elo) 2219 2031 2132 1996 1719
General intelligence AA Intelligence Index v5.1
General intelligence AA Intelligence Index v5.1 65 55 62 61 59
Business workflows AutomationBench 1.5
Business workflows AutomationBench 1.5 63.0% 27.0% 45.0% 45.0% 71.0%
Healthcare HealthBench Professional (AA, raw)
Healthcare HealthBench Professional (AA, raw) 76.7% 71.4% 71.1% 72.0% 75.1%
Visual reasoning BenchCAD 2.1 (with tools)
Visual reasoning BenchCAD 2.1 (with tools) 91.4% 65.3% 83.5% – –
Robotics RoboDojo Sim †
Robotics RoboDojo Sim † 82.2% 39.4% 64.9% 75.5% 44.2%
Cybersecurity CVE Rediscovery ‡
Cybersecurity CVE Rediscovery ‡ 91.2% 81.2% 91.0% Claude Mythos 5.2 – –
Computational materials science Internal benchmark
Computational materials science Internal benchmark 56.6 46.3 54.1 – –
Unless otherwise noted, scores are at each model’s highest effort setting where reported. For more information, see the system card . † RoboDojo Sim: All scores are from our own runs. See the system card for methodology and setup differences. ‡ CVE Rediscovery: An internal evaluation run with cyber and bio safeguards off.
Sonnet 5.6 Sonnet 5.5 GPT-6.3 Astra GPT-6.2 Sol Gemini 4 Neon Gemini Helium
Agentic coding FrontierCode 2.0 Main
Agentic coding FrontierCode 2.0 Main 52.1% Xhigh effort 42.2% 44.1% 43.8% 46.2% High effort 37.0%
Agentic coding Terminal-Bench 4.1
Agentic coding Terminal-Bench 4.1 67.9% 68.8% 67.3% 61.5% 65.2% 60.0%
Agentic scientific research Terminal-Bench-Science 0.1
Agentic scientific research Terminal-Bench-Science 0.1 74.9% 59.9% 78.9% 68.0% 70.5% 61.0%
Legal work Harvey LAB 2.0 (Elo)
Legal work Harvey LAB 2.0 (Elo) 2109 2029 1996 – 1719 –
General intelligence AA Intelligence Index v5.1
General intelligence AA Intelligence Index v5.1 59 52 61 54 59 55
Business workflows AutomationBench 1.5
Business workflows AutomationBench 1.5 50.0% 35.0% 45.0% – 71.0% 52.0%
Healthcare HealthBench Professional (AA, raw)
Healthcare HealthBench Professional (AA, raw) 76.1% 70.8% 72.0% 65.3% 75.1% –
Visual reasoning BenchCAD 2.1 (with tools)
Visual reasoning BenchCAD 2.1 (with tools) 82.0% 60.9% – 73.1% – –
Robotics RoboDojo Sim †
Robotics RoboDojo Sim † 59.6% 37.6% 75.5% 53.2% 44.2% –
Cybersecurity CVE Rediscovery ‡
Cybersecurity CVE Rediscovery ‡ 85.6% 82.5% – – – –
Computational materials science Internal benchmark
Computational materials science Internal benchmark 45.5 41.2 – – – –
Unless otherwise noted, scores are at each model’s highest effort setting where reported. For more information, see the system card . † RoboDojo Sim: All scores are from our own runs. See the system card for methodology and setup differences. ‡ CVE Rediscovery: An internal evaluation run with cyber and bio safeguards off.
The graphs below plot capability against cost per task. At default effort, Opus 5.6 outperforms Opus 5.5 at a similar or lower cost per task. Sonnet 5.6 also provides substantially better results than Sonnet 5.5. To be more thorough in its coding work, it pulls more tools into its context and costs around 10% more at default levels in Claude Code. For cost-sensitive use cases, setting Sonnet 5.6’s effort level to Low reduces costs while still producing stronger results than Sonnet 5.5.
FrontierCode 2.0 Artificial Analysis Intelligence Index v5.1 Computational materials science
FrontierCode 2.0 Artificial Analysis Intelligence Index v5.1 Computational materials science
FrontierCode 2.0 Score vs. cost
Opus 5.6
Sonnet 5.6
Opus 5.5
Sonnet 5.5
Fable 5.2
GPT-6.3 Astra
GPT-6.2 Sol
Gemini 4 Neon
Gemini Helium
At Medium effort, Opus 5.6 scores 56% to Opus 5.5’s 31% at a lower cost per rollout. Sonnet 5.6 scores 47% to Sonnet 5.5’s 15% but at a higher cost ($0.59 vs. $0.37); at Low effort it scores 42% for $0.48. Both models score above competitor models across price points.
Artificial Analysis Intelligence Index v5.1 Score vs. cost
Opus 5.6
Sonnet 5.6
Opus 5.5
Sonnet 5.5
Fable 5.2
GPT-6.3 Astra
GPT-6.2 Sol
Gemini 4 Neon
Gemini Helium
At Medium effort, Opus 5.6 scores 59 to Opus 5.5’s 45, and Sonnet 5.6 scores 49 to Sonnet 5.5’s 28, both at a lower cost per task. Opus 5.6 tops the chart at Max effort (65), and at High effort it matches GPT-6.3 Astra’s best score (61) for about one-third of the cost. Costs for Opus 5.6 and Sonnet 5.6 are our estimates from Artificial Analysis’s token counts.
Computational materials science Score vs. cost
Opus 5.6
Sonnet 5.6
Opus 5.5
Sonnet 5.5
Fable 5.2
An internal benchmark on computational materials science. At Medium effort, Opus 5.6 scores 46, above Opus 5.5’s 33, at about two-thirds of the cost per task. Sonnet 5.6 at Medium scores 37, above Sonnet 5.5’s 30 at High, for about the same cost.
Working with Opus 5.6 and Sonnet 5.6
We and our early testers ran a variety of tests on the two models to see what the improvements on the above benchmarks mean in practice. We describe a few of them below.
Complex work with Opus 5.6
We asked Opus 5.6 and Opus 5.5 to build a virtual computer that could run a Linux desktop operating system inside a browser tab—and gave them 10 minutes to do so. Opus 5.5 told us the time limit wasn’t long enough and didn’t complete the task. By contrast, Opus 5.6 managed to build a working (if slow) virtual computer in three out of five attempts. When we increased the time limit to 12 hours, both models succeeded, but Opus 5.6’s virtual computer started up in 35 seconds, compared with two minutes in the case of Opus 5.5.
To compare their physical engineering skills, we asked Opus 5.6 and Opus 5.5 to design a circuit board that doubled as an electric motor (see the video below). Working from our drawings, rules, and feedback, each model had to choose the parts, design the circuit, and lay out the board—and then adapt when we changed our mind and asked for different specifications. Opus 5.6’s board passed all of our checks in three of five attempts (missing only one check in the other two); Opus 5.5’s board was missing crucial connections and never passed all the checks.
Opus 5.5 Opus 5.6
Claude Opus 5.5
Claude Opus 5.6
Opus 5.5 Opus 5.6
Opus 5.6 and Opus 5.5 each design a circuit board that doubles as a motor, then rework it to fit new specs. The video is sped up; it shows the middle-scoring run of each model’s five attempts, at their highest effort setting. The boards are simulated and were not built in reality. The messages after the first one were written for the video, and the design reviews were automated.
For customers in our Cyber Verification Program , Opus 5.6 is also better at practical cybersecurity tasks. They found that it was on par with, or even stronger than, Claude Mythos 5.2 when it came to finding software vulnerabilities. In some cases, it even found new bugs in code that Claude Mythos 5.2 had already checked.
Vision and design
Today’s models show particular improvements in vision and spatial awareness. These skills also apply to computer use, where Claude uses a mouse cursor and keyboard similarly to a human user. 1 The comparisons below show how the performance of Opus 5.6 compares with that of its predecessor, Opus 5.5, on two tasks where models had to use a computer (as o
[…текст скорочено]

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
SubQ Savant 1.5 scores 51 on the Coding Agent Index
SubQ Savant 1.5 scores 51 on the Artificial Analysis Coding Agent Index, placing it on the Pareto frontier for score vs. Cost per Task
December 21, 2026
Kimi K3.2 Flash scores 43 on the Artificial Analysis Intelligence Index, showing performance levels equivalent to GPT-6.3 Astra on agentic knowledge work
Kimi K3.2 Flash scores level with Kimi K3.1 Pro (43) and MiniMax-M4 (max, 43), 5 points ahead of DeepSeek V4.1 Flash 1214 (max, 38)
December 21, 2026
Announcing Artificial Analysis Intelligence Index v5.1
FrontierPhysics joins the Index, AutomationBench-AA and GDP.pdf are upgraded, and Claude Fable 5.2 (max) narrowly leads GPT-6.3 Astra (max). Scores across models are ~3 points lower on average, but the top three models keep their order.
December 18, 2026

### Джерело 3: https://artificialanalysis.ai/articles/aa-omniscience-knowledge-hallucination-benchmark

Artificial Analysis K
All articles
November 16, 2025
AA-Omniscience: Knowledge and Hallucination Benchmark
Announcing AA-Omniscience , our new benchmark for knowledge and hallucination across >40 topics, where all but three models are more likely to hallucinate than give a correct answer
For up to date AA-Omniscience scores, see the AA-Omniscience evaluation page .
Embedded knowledge in language models is important for many real world use cases. Without knowledge, models make incorrect assumptions and are limited in their ability to operate in real world contexts. Tools like web search can support but models need to know what to search for (e.g. models should not search for 'Multi Client Persistence' for an MCP query when it clearly refers to 'Model Context Protocol').
Hallucination of factual information is a barrier to being able to rely on models and has been perpetuated by every major evaluation dataset. Grading correct answers with no penalty for incorrect answers creates an incentive for models (and the labs training them) to attempt every question. This problem is clearest when it comes to knowledge: factual information should never be made up, while in other contexts attempts that might not work are useful (e.g. coding new features).
AA-Omniscience Index is the key metric we report for AA-Omniscience, and it tests hallucination by punishing models for for guessing over admitting they do not know the answer. AA-Omniscience shows that all but three models are more likely to hallucinate than provide a correct answer when given a difficult question. AA-Omniscience will complement the Artificial Analysis Intelligence Index to incorporate measurement of knowledge and probability of hallucination.
AA-Omniscience details :
🔢 6,000 questions across 42 topics within 6 domains ('Business', 'Humanities & Social Sciences', 'Health', 'Law', 'Software Engineering', and 'Science, Engineering & Mathematics')
🔍 89 sub-topics including Python data libraries, Public Policy, Taxation, and more, giving a sharper view of where models excel and where they fall short across nuanced domains
🔄 Incorrect answers are penalized in our Knowledge Reliability Index metrics to punish hallucinations
📊 3 Metrics: Accuracy (% correct), Hallucination rate (% incorrect of incorrect/abstentions), AA-Omniscience Index (+1 for correct, -1 for incorrect where answered, 0 for abstentions where the model did not try to answer)
🤗 Open source test dataset: We're open sourcing 600 questions (10%) to support labs develop factual and reliable models. Topic distribution and model performance follows the full set (see HuggingFace repo )
📃 Paper: See AA-Omniscience paper for more details
Key findings:
🥇 Claude 4.1 Opus takes first place in Omniscience Index, followed by last week's GPT-5.1 and Grok 4: Even the best frontier models score only slightly above 0, meaning they produce correct answers on the difficult questions that make up AA-Omniscience only marginally more often than incorrect ones. Anthropic's leadership is driven by low hallucination rate, whereas OpenAI and xAI's positions are primarily driven by higher accuracy (percentage correct).
AA-Omniscience Index
🥇 xAI's Grok 4 takes first place in AA-Omniscience Accuracy (our simple 'percentage correct' metric), followed by GPT-5 and Gemini 2.5 Pro: xAI's win may be enabled by scaling total parameters and pre-training compute: Elon Musk revealed last week that Grok 4 has 3 trillion total parameters, which may be larger than GPT-5 and other proprietary models
AA-Omniscience Accuracy
🥇 Claude sweeps the hallucination leaderboard: Anthropic takes the top three spots for lowest hallucination rate, with Claude 4.5 Haiku leading at 28%, over three times lower than GPT-5 (high) and Gemini 2.5 Pro. Claude 4.5 Sonnet and Claude 4.1 Opus follow in second and third at 48%
AA-Omniscience Hallucination Rate
💭 High knowledge does not guarantee low hallucination: Hallucination rate measures how often a model guesses when it lacks the required knowledge. Models with the highest accuracy, including the GPT-5 models and Gemini 2.5 Pro, do not lead the AA-Omniscience Index due to their tendency to guess over abstaining. Anthropic models tend to manage uncertainty better, with Claude 4.5 Haiku achieving the lowest hallucination rate at 26%, ahead of 4.5 Sonnet and 4.1 Opus (48%)
AA-Omniscience Accuracy vs AA-Omniscience Index
📊 Models vary by domain: Models differ in their performance across the six domains of AA-Omniscience - no model dominates across all. While Anthropic's Claude 4.1 Opus leads in Law, Software Engineering, and Humanities & Social Sciences, GPT-5.1 from Open AI achieves the highest reliability on Business questions, and xAI's Grok 4 performs best in Health and in Science, Engineering & Mathematics. Model choice should align with the use case rather than choosing the overall leader
AA-Omniscience Index Across Domains (Normalized)
📈 Larger models score higher on accuracy, but not always reliability: Larger models tend to have higher levels of embedded knowledge, with Kimi K2 Thinking and DeepSeek R1 (0528) topping accuracy charts over smaller models. This advantage does not always hold on the AA-Omniscience Index. For example, Llama 3.1 405B from Meta beats larger Kimi K2 variants due to having one of the lowest hallucination rates among models (51%)
AA-Omniscience Index vs Total Parameters (above); AA-Omniscience Accuracy vs Total Parameters (below)
Read more about the evaluation and methodology in our AA-Omniscience paper
Explore sample questions and evaluate your model on a subset of AA-Omniscience with our HuggingFace dataset
See detailed AA-Omniscience results on the AA-Omniscience evaluation page
Read the latest
Claude Opus 5.6 takes the #1 spot on the Artificial Analysis Intelligence Index at less than half the Cost per Task of Fable 5.2
Opus 5.6 (max) scores 65, up 10 points from Opus 5.5, and Opus 5.6 (xhigh) matches Claude Fable 5.2 (max) at ~10% of its Cost per Task and Sonnet 5.6 (max) scores 59, up 7 points from Sonnet 5.5
December 21, 2026
SubQ Savant 1.5 scores 51 on the Coding Agent Index
SubQ Savant 1.5 scores 51 on the Artificial Analysis Coding Agent Index, placing it on the Pareto frontier for score vs. Cost per Task
December 21, 2026
Kimi K3.2 Flash scores 43 on the Artificial Analysis Intelligence Index, showing performance levels equivalent to GPT-6.3 Astra on agentic knowledge work
Kimi K3.2 Flash scores level with Kimi K3.1 Pro (43) and MiniMax-M4 (max, 43), 5 points ahead of DeepSeek V4.1 Flash 1214 (max, 38)
December 21, 2026

### Джерело 4: https://siliconangle.com/2026/12/21/anthropic-ships-claude-opus-5-6-and-sonnet-5-6-amid-backlash-over-its-pretraining-block/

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

### Джерело 5: https://www.notebookcheck.net/Claude-Opus-5-6-tops-an-independent-test-but-free-users-get-Sonnet.1485914.0.html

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