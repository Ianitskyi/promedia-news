-- Німецькі ліди (01.01.2027): речення, розірване після «Mio.», і «von Verlegerinhalte» → «von Verlegerinhalten».
-- updated_at не змінюємо. Повторний запуск нічого не робить.
UPDATE articles SET body_md_de = replace(body_md_de, '1,5 Mio.' || char(10) || char(10) || 'UAH, so die Redaktion.', '1,5 Mio. UAH, so die Redaktion.')
WHERE slug = 'novyi-chernihiv-druhyi-rik-bez-biudzhetnykh-hroshei-na-zarplaty' AND instr(body_md_de, '1,5 Mio.' || char(10) || char(10) || 'UAH') > 0;
UPDATE articles SET body_md_de = replace(body_md_de, 'von Verlegerinhalte durch', 'von Verlegerinhalten durch'), excerpt_de = replace(excerpt_de, 'von Verlegerinhalte durch', 'von Verlegerinhalten durch')
WHERE slug = 'vydavets-daily-mail-uviishov-do-nato-novyn-proty-bezkontrolnoho-shi' AND instr(body_md_de, 'von Verlegerinhalte durch') > 0;
