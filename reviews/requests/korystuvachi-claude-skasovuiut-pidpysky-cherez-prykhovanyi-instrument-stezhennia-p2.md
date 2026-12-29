---
kind: news
pass: 2
slug: korystuvachi-claude-skasovuiut-pidpysky-cherez-prykhovanyi-instrument-stezhennia
conflict: claude
sources:
  - https://www.axios.com/2026/12/29/anthropic-backlash-claude-secret-tracking-tool
  - https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude
  - https://github.com/LiteLoaderCC/claude-risk-control-report/blob/main/README.en.md
---
# Користувачі Claude скасовують підписки через прихований інструмент стеження, — Axios

Перевірка могла рахувати натискання клавіш і рухи миші. Anthropic каже, що ловила шахраїв і чатів не читала.

Частина користувачів ШІ-помічника Claude відмовляється від платних підписок: у застосунку для комп'ютерів сторонні розробники знайшли інструмент стеження, про який американська компанія Anthropic не попереджала.

Про це 29 грудня [повідомило](https://www.axios.com/2026/12/29/anthropic-backlash-claude-secret-tracking-tool) американське видання Axios. Обурюються й скасовують підписки керівники з кібербезпеки, розробники та активні користувачі. Скільки людей скасували підписку, Axios не пише.

Журналісти видання самі вивчили код застосунків для Mac і Windows. Інструмент під назвою Umber Finch міг визначити унікальний ідентифікатор комп'ютера, перевірити, чи заблоковано екран і чи зашифровано диск. Ще він міг протягом п'яти секунд рахувати натискання клавіш і рухи миші в Claude. Які саме клавіші натискають, код не фіксував, ідеться у [звіті](https://github.com/LiteLoaderCC/claude-risk-control-report/blob/main/README.en.md) розробників проєкту LiteLoaderCC, які його дослідили. За даними Axios, Anthropic могла запускати перевірки віддалено, без оновлення застосунку. Способу відмовитися від них видання не знайшло.

==«Довіра. Заробляється краплями. Втрачається відрами»==, — так відреагував у соцмережі X **Джордж Курц**, керівник компанії з кібербезпеки CrowdStrike. Його слова наводить Axios.

Anthropic [пояснює](https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude), що шукала тих, хто масово створює фальшиві акаунти й перепродує їх. За словами компанії, тест тривав із 15 до 27 грудня й охопив менш ніж 10% особистих акаунтів у застосунку, безплатних і платних. Корпоративних тарифів Team і Enterprise він не стосувався, але перевірити могли й робочий комп'ютер, якщо на ньому користувалися особистим акаунтом.

Компанія запевняє, що не читала чатів, документів і набраного тексту. Водночас вона визнає, що збирала, зокрема, ідентифікатори й серійні номери пристроїв, дані про VPN, часовий пояс і країну. Більшість ідентифікаторів, за її словами, хешували, тобто перетворювали на нечитний код, ще на комп'ютері користувача. Код був ширшим, ніж потребував тест, і міг відкрити доступ до даних, яких компанія, як вона каже, не збирала. Про підрахунок натискань у її поясненні не згадано.

За словами Anthropic, тест вимкнено для всіх. Зібрані дані вона обіцяє видалити, крім тих, які мусить зберігати за законом. Щоб прибрати неактивний код, компанія радить оновити застосунок. Схожий тест був і в застосунках для iOS та Android, його теж вимкнули, а код приберуть наступні оновлення.

Чиї саме комп'ютери перевіряли і які дані компанія справді отримала й скільки з них зберегла, невідомо, зазначає Axios. За даними видання, цього року Anthropic уже вдруге прибирає приховане стеження після критики. У липні йшлося про тест, спрямований на тих, хто користувався Claude з Китаю або через проксі, пов'язані з китайськими ШІ-лабораторіями.

---

*Логотип Claude. Зображення: [Anthropic](https://www.anthropic.com/press-kit).*

*За матеріалами [Axios](https://www.axios.com/2026/12/29/anthropic-backlash-claude-secret-tracking-tool), [Anthropic](https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude) і [LiteLoaderCC](https://github.com/LiteLoaderCC/claude-risk-control-report/blob/main/README.en.md).*

*Цитату перекладено з англійської.*

*Цей текст згенеровано автоматично за технічним завданням ГО «ПроМедіа» (ProMedia) за допомогою Claude — продукту компанії Anthropic, про яку йдеться в новині. Рішення про публікацію ухвалює Андрій Яніцький.*


<!-- SOURCE-TEXTS -->
## ТЕКСТИ ДЖЕРЕЛ ДЛЯ ЗВІРКИ (не частина статті; стиль і правила до них не застосовуй)

### Джерело 1: https://www.axios.com/2026/12/29/anthropic-backlash-claude-secret-tracking-tool
(текст не отримано: HTTP 403; за потреби перевір вебпошуком)

### Джерело 2: https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude

We've updated Claude Desktop to remove a recent fraud prevention test we ran across fewer than 10% of Free, Pro, Max, and Ultra accounts. We did not run this test on Team or Enterprise accounts. The test did not read your chats, documents, or anything you typed. Additionally, we are deleting the information collected as part of this test.
This test has been turned off for all users. Additionally, to remove the inactive code, update Claude Desktop to the latest version .
Claude Desktop will automatically update, unless you use Linux or your organization manages your updates. If you use Linux and installed Claude with apt, run “sudo apt update && sudo apt upgrade” to get the latest version. If your organization manages your updates, ask your IT team to install it. You can also download updates at claude.ai/download .
About this update
In recent months we observed a spike in account abuse, including concerted efforts to create fake accounts in bulk and resell them to people who've been banned or live in regions we don't support. In December 2026, we ran a test designed to help us better identify the accounts behind this activity and help keep your account secure.
We've ended the test for everyone, are deleting the data we collected as part of it, and are removing the code from the app.
Preventing fraud is important, but with this test we added code to our app that led to confusion about what data we were collecting, and why. While our intention was only to gather limited data that would help us prevent abuse, this code was broader than the test required, and could have allowed for access to data that we did not collect. We will find ways to be more transparent with users when conducting similar tests in the future.
What this means for you
The test ran in Claude Desktop from December 15 to 27 and reached fewer than 10% of Free, Pro, Max and Ultra accounts using the app. It never ran on Team or Enterprise plans, API accounts, or Claude Code in the terminal. You may have been included if you used a personal plan, even on a work device.
What we collected as part of this test
The details varied by device, but included:
Device identifiers: Machine IDs, hardware serial numbers, and public keys from the computer's security chip (TPM). These were hashed (converted to a scrambled code) on your computer before the report was sent. The one exception is a public key that our app created, which we hashed before storing it.
Hardware: Processor, memory, graphics card, and disk model.
System and security settings: Operating system version, disk encryption status, and antivirus status.
Network settings: Connection type, including whether a VPN or proxy was in use.
Region settings: Time zone, language, and country.
Device setup: Whether the computer was accessed remotely or managed by an employer or school.
Specific tools: Whether certain tools were present, such as ones used to disguise a device.
What we did not collect: As part of this test, we did not read your chats, your documents, or anything you typed.
Updating your desktop app removes the inactive code from your device and we are deleting the data we collected during this test.
FAQ
Was my account included?
The test ran on fewer than 10% of Free, Pro, Max and Ultra accounts using Claude Desktop between December 15 and 27. We are deleting the data collected as part of this test.
What version of Claude Desktop includes the reversal of the test code?
Version 20.3155.2 on the “stable” release channel (the default channel). For the “latest” release channel, use version 20.9373.0 or higher. For the “ staggered ” release channel, use 19.39161.8 or higher.
Were Team or Enterprise accounts included?
No. The test didn't run on Team, Enterprise, or API accounts. If you used a personal account on a work device, that personal account may have been included. The data collected as part of this test is being deleted.
Does this affect third-party installs or Claude for Government?
No. This test never ran on third-party Claude nor Claude for Government .
Did you read my chats or documents?
No. The check didn't read your chats or the contents of your documents.
Could this be used to control my computer?
No. The check only collected the information described above. It couldn't control your device.
How do I make sure my data is deleted?
You don't need to do anything. We're deleting the data collected during this test, except in limited circumstances where we're legally required to keep it, in accordance with our Privacy Policy .
Does this affect the Claude app on my phone?
Our iOS and Android apps also included code related to a similar test. Those are also turned off and no longer collecting data. We’re also deleting the associated data collected. Upcoming iOS and Android app updates will remove the related code from our mobile apps. You don't need to do anything right now. When the update is available, install it from the App Store or Google Play, or your phone will install it for you if automatic updates are on.
If I see a file named Umber Finch, is that a sign that my data has been collected?
No. Having this file on your computer does not mean that the device check ran or that any data was collected. Claude Desktop created it when it asked our servers for permission to run the check, before collecting anything. For Team and Enterprise plans the check did not run. This test ran across fewer than 10% of Free, Pro, Max, and Ultra accounts.

### Джерело 3: https://github.com/LiteLoaderCC/claude-risk-control-report/blob/main/README.en.md

What Does Claude Actually See?
A field guide to client-side risk-control reporting in Claude Desktop, Claude Code CLI, and the Android APK
简体中文 · English
This is a public investigation notebook and a technical record that other people can check.
We do not have Anthropic's server code or anyone's account data. We simply opened the clients installed on our own computers and phone, followed the POST requests in the code, and looked at what those clients prepare to hand over.
Real account IDs, organization IDs, and private runtime reports are removed. What remains is mechanism, categories of data, version numbers, code paths that can be checked in official installers, and a clear account of what we do not know. The original umber-finch encrypted payload, its 32-byte decryption key, decrypted wasm/WAT, wrapper code, and verification script are included as evidence under evidence/umber-finch/ .
Important
Update (2026-12-28): the latest stable release, 20.3155.2 , has removed umber-finch .
We checked both official packages of 20.3155.2 byte by byte: macOS arm64 (DMG 279,048,383 bytes) and Windows x64 (Squirrel installer 283,837,600 bytes, wrapping AnthropicClaude-20.3155.2-full.nupkg ). Neither package contains umber-finch.bin ; in app.asar , the strings umber-finch , umberFinch , sendUmberFinch , umberFinchAsk , device_check_token , and remote gate 4002574122 all occur 0 times, and heavy-work-worker no longer contains an umberFinchAsk call. The previous stable, 20.3155.1 , had all of them. See evidence/umber-finch/20.3155.2/verification.json for the verification record.
Other reporting channels (telemetry, crash reports, etc.) were not re-audited. The investigation below is kept as the record for 19.39161.4 / 20.3155.1 .
The short version
The heaviest desktop piece is called umber-finch . The server first hands the client a temporary key ( grant ); the client uses it to decrypt a local wasm program. The outer wrapper collects a few dozen basics; the inner wasm made 153 native system queries on Windows and built a 136-field report. Beyond hardware, it looks at loaded modules (Frida, MinHook, Sandboxie, Proxifier, etc.), proxy hints, hosts changes, TPM, Secure Boot, listening ports, sessions, and user names. (Update: this module is gone from stable 20.3155.2 ; see the note above.)
Desktop does not have just one device check. Usage statistics, page performance, anonymous failure rows, Sentry errors/crash dumps (an unredacted memory snapshot may be attached), and the device check form five reporting paths. Bundled web code also contains autocomplete and draft-sync logic that may send text before the Send button is pressed — but that last point comes from bundled code only, not a live capture of the remote claude.ai page.
Claude Code CLI tells a different story. We found no umber-finch , but it does not need to inspect your motherboard: every /v1/messages carries device_id , account_uuid , session_id , the working directory, Git context, and system environment; telemetry adds process stats, terminal/IDE, package managers, tengu_init (68 fields in our capture), and CLI flags. Pointing ANTHROPIC_BASE_URL at a gateway does not turn off telemetry to api.anthropic.com .
Android is a separate building, not a smaller desktop. Three main doors: Sift (the raw Android ID ), Anthropic's own device_check_token (an encrypted VM in the APK, AndroidKeyStore attestation, and Play Integrity), and event/diagnostic/analytics SDKs. The client does not block you locally for using a VPN, root, an emulator, or a timezone; it reads those states, reports them, and the server decides.
Put together, the three clients see more than any one report. Account UUIDs, persistent device IDs, egress IP, timing, organization policy, third-party risk data, and client history meet on the server. The client is a witness; we do not hold the verdict.
"The code can do it" is not "it happens every time." Remote gates, sign-in mode, organization compliance, and platform behavior change what actually runs. Every claim below comes with its version and its blind spots.
Meet the three subjects
Subject
Version
What we did
What we can conclude
Claude Desktop (macOS)
19.39161.7
Static reading of the extracted app.asar
Reporting paths, headers, account states, GrowthBook, managed policy
Claude Desktop (Windows)
19.39161.4
Unpacked installer; reviewed the device-check wrapper and encrypted file
Triggers, data lanes, encrypted container structure
Claude Desktop (Windows)
20.3155.1
Captured traffic after a 1p sign-in; decrypted the payload offline with the grant and ran the wasm
Full device-check chain, 153 native queries, 136-field report, 8,291-byte output
Claude Desktop (macOS / Windows)
20.3155.2
Downloaded the official macOS arm64 DMG and Windows x64 installer; byte-searched app.asar , ion-dist.asar , and workers
umber-finch payload, identifiers, and worker call are gone (verification record in evidence)
Claude Code CLI
2.1.308 / 2.1.354 / 2.1.358
Static analysis of 2.1.308 (Bun standalone), string comparison for 2.1.354 , live capture on 2.1.358
Model-request metadata, event logs, switch matrix, headers, account/org logic
Claude for Android
1.261218.19
Pulled base.apk and three split APKs from a phone; JADX decompilation and native-library review
Sift, Anthropic device check, Play Integrity, event/diagnostic lanes; no live capture
Desktop looks deepest, CLI looks nearest, Android looks broadest. None of them replaces the others.
Chapter 1 — The 255 KB at 1 a.m.: how Desktop runs a checkup
Update (2026-12-28): This chapter documents 19.39161.4 and 20.3155.1 . Stable 20.3155.2 no longer contains umber-finch ; the chapter is kept as a historical record.
On the evening of December 25, 2026, Windows Claude Desktop had just signed in to a 1p account. network-inspector recorded:
POST /api/organizations/{org}/device_check_token
HTTP 200
Nothing sexy about it. But earlier that day we had been staring at another file in the Windows install: resources/umber-finch.bin .
It is fixed per version: 191,337 bytes in 19.39161.4 , 255,597 bytes in 20.3155.1 . It does not open a socket or read your chats. Just a file sitting there. Yet there was a worker thread, a burst of network activity about 30 seconds after login, and a name that sounds like a joke: umber-finch .
The file was encrypted, and the key was not local.
The first letter is not a questionnaire; it is an invitation with a one-time key
The first response returned 1,136 bytes of JSON:
c : a 64-character challenge;
v : a list of 26 requested checks ;
u : [1] ;
g : 894 base64url characters — 670 bytes of grant after decoding.
v is the server's menu for this round. The outer wrapper implements a whitelist; fields not named in v are not collected. g is the medicine: the first 32 bytes of grant are an AES-256-GCM key.
That explained the container. It holds several mutually exclusive candidate blocks , each an envelope with its own lock:
u32_be(L) | nonce[12] | ciphertext[L-28] | tag[16]
Trying grant[0:32] in order, only block index 1 authenticated. Out came:
a 4-byte length prefix;
an 814-byte JSON descriptor;
a 61,712-byte wasm program ;
62,530 bytes of plaintext in total.
A counter-intuitive discovery: we assumed "one file per version, therefore one key per version." The same grant captured on 20.3155.1 also opened block 1 of the older 19.39161.4 file. The plaintext length (62,265 bytes) and wasm (61,447 bytes) differed; the descriptor was identical. The file is per-version; the key is not. It looks more like per-cohort/per-account/rotating delivery, and we do not know the real rule.
Moving the checkup machine into a lab
We rebuilt the worker's host bridge as an offline harness, loaded the native claude-native-binding.node from 20.3155.1 , and gave the VM the real umberFinchAsk , P-256 ECDH, random bytes, and AES-256-CTR. Then we ran the wasm.
The result: 153 native ask queries, zero exceptions, and a 136-field report JSON in VM memory.
That report does not represent any real Claude run. The process was node.exe , some given inputs were placeholders, and the PID, versions, command line, and loaded modules belonged to the test process. It tells us what the component can ask , not what Claude actually reported .
The output was always 8,291 bytes — even when every query returned fake data. Equal length only means equal format, not equal content. A useful reminder that reverse engineering often fools you with "it fits just right."
What does it actually ask?
The outer wrapper collects roughly 38 fields, some sent directly as facts and some passed to the wasm as given . Combined with inner queries:
Area
Visible in the outer layer
Actually queried by the inner component
System & hardware
OS version/build, CPU model/cores/arch, RAM, GPU vendor/device IDs, driver version, display, BIOS vendor/product, home-volume capacity, locale/timezone
MachineGuid, SQM MachineId, Windows ProductId, hardware-profile GUID, CPU topology, GPU driver, disk/board/BIOS/firmware, monitor/audio devices, TPM endorsement/storage-root public keys, install date, boot ID
Runtime state
Uptime, battery, idle bucket, screen lock, RDP session, admin token, install channel, launch timing, GPU acceleration state
Loaded modules, process command line, startup arguments, environment variables, WTS session type, user/admin names, Node/Electron versions
Security & licensing
fact.d39 hardware-key proof, d129 local random value, TLS-root anomaly count, DevTools tri-state, non-default userData
Secure Boot, Defender service/realtime/tamper/signature, WSC providers, BitLocker, TPM, code-integrity policy, activation/licensing, KMS, developer mode, Insider state, third-party security services
Environment & traces
System proxy result, 5-second key/mouse counts , launch flags
Debugger/VM/cloud signatures (VMware, VirtualBox, QEMU, Parallels, Xen, AWS, GCE, Azure), injection/hook tools (Frida, MinHook, EasyHook, Detours, libsubstrate, Sandboxie, Proxifier, faketime), hosts changes, network interface/IP table, listening TCP ports, DNS/RDP/SSH/domain join/NTP
A few details stick with you:
The five-second input counter really only counts. It does not read characters or mouse coordinates; it counts key/mouse events in the main window over five seconds. Still a behavioral signal.
The clash proxy label comes from a port, not a process name. The inner component checks listening TCP ports and has a ^7890$ rule. A different proxy listening on 7890 got labeled clash on the test machine.
It really enumerates loaded modules. DLL names from the test process showed up in the offline run. The hook/sandbox tool signatures are not decoration.
No explicit Authenticode/app-signature check appeared in this tested path. But injection/hook detection is real, so "would LiteLoaderCC be recognized?" stays honestly unknown . No liteloader / asar strings appeared in this run, but some strings are obfuscated.
Lack of chat access does not mean it knows nothing. Usernames, paths, environment variables, sessions, and network configuration together describe a person far better than "a computer running Claude."
What we still do not know: the mapping between the 136 fields and 153 queries, the trailing 16-byte checksum, how the server stores/uses reports, key rotation, the macOS App Attest/DeviceCheck branch, and the Windows multi-step challenge. And again: the offline report is a test process, not a real user's data.
Chapter 2 — Desktop has more than one mouth
In macOS 19.39161.7 , we found at least five paths:
Path
Possible contents
Personal control
Usage events → /api/event_logging/v2/batch
Account/org UUID, install ID, CPU model, RAM, OS version/build, arch, process usage, event fields
Yes: claude.ai statistics cookie; refusal stops and drops the queue
Web performance (Datadog RUM)
Page timing and errors; replay sample rate 0; no automatic click capture
Statistics choice or browser GPC
Anonymous failure rows → same endpoint
A few fixed failures, user ID hardcoded anonymous , no
[…текст скорочено]