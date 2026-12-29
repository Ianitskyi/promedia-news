-- «Труха» латиницею — Truexa, як вона пише себе сама (правка Андрія Яніцького, 29.12.2026, 01:57).
-- Лише іншомовні поля й підписи; адреси посилань (малі літери) не зачіпає. updated_at не змінюємо, щоб не запускати переклади наново. Виконується один раз.
CREATE TABLE IF NOT EXISTS editorial_data_fixes (name TEXT PRIMARY KEY);
UPDATE articles SET title_en = replace(replace(replace(replace(replace(title_en, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy')
WHERE (instr(title_en, 'Trukh') > 0 OR instr(title_en, 'Truha') > 0 OR instr(title_en, 'Truhy') > 0 OR instr(title_en, 'Trucha') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET excerpt_en = replace(replace(replace(replace(replace(excerpt_en, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy')
WHERE (instr(excerpt_en, 'Trukh') > 0 OR instr(excerpt_en, 'Truha') > 0 OR instr(excerpt_en, 'Truhy') > 0 OR instr(excerpt_en, 'Trucha') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET body_md_en = replace(replace(replace(replace(replace(body_md_en, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy')
WHERE (instr(body_md_en, 'Trukh') > 0 OR instr(body_md_en, 'Truha') > 0 OR instr(body_md_en, 'Truhy') > 0 OR instr(body_md_en, 'Trucha') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET title_crh = replace(replace(replace(replace(replace(title_crh, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy')
WHERE (instr(title_crh, 'Trukh') > 0 OR instr(title_crh, 'Truha') > 0 OR instr(title_crh, 'Truhy') > 0 OR instr(title_crh, 'Trucha') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET excerpt_crh = replace(replace(replace(replace(replace(excerpt_crh, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy')
WHERE (instr(excerpt_crh, 'Trukh') > 0 OR instr(excerpt_crh, 'Truha') > 0 OR instr(excerpt_crh, 'Truhy') > 0 OR instr(excerpt_crh, 'Trucha') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET body_md_crh = replace(replace(replace(replace(replace(body_md_crh, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy')
WHERE (instr(body_md_crh, 'Trukh') > 0 OR instr(body_md_crh, 'Truha') > 0 OR instr(body_md_crh, 'Truhy') > 0 OR instr(body_md_crh, 'Trucha') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET title_de = replace(replace(replace(replace(replace(title_de, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy')
WHERE (instr(title_de, 'Trukh') > 0 OR instr(title_de, 'Truha') > 0 OR instr(title_de, 'Truhy') > 0 OR instr(title_de, 'Trucha') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET excerpt_de = replace(replace(replace(replace(replace(excerpt_de, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy')
WHERE (instr(excerpt_de, 'Trukh') > 0 OR instr(excerpt_de, 'Truha') > 0 OR instr(excerpt_de, 'Truhy') > 0 OR instr(excerpt_de, 'Trucha') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET body_md_de = replace(replace(replace(replace(replace(body_md_de, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy')
WHERE (instr(body_md_de, 'Trukh') > 0 OR instr(body_md_de, 'Truha') > 0 OR instr(body_md_de, 'Truhy') > 0 OR instr(body_md_de, 'Trucha') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET title_pl = replace(replace(replace(replace(replace(title_pl, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy')
WHERE (instr(title_pl, 'Trukh') > 0 OR instr(title_pl, 'Truha') > 0 OR instr(title_pl, 'Truhy') > 0 OR instr(title_pl, 'Trucha') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET excerpt_pl = replace(replace(replace(replace(replace(excerpt_pl, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy')
WHERE (instr(excerpt_pl, 'Trukh') > 0 OR instr(excerpt_pl, 'Truha') > 0 OR instr(excerpt_pl, 'Truhy') > 0 OR instr(excerpt_pl, 'Trucha') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET body_md_pl = replace(replace(replace(replace(replace(body_md_pl, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy')
WHERE (instr(body_md_pl, 'Trukh') > 0 OR instr(body_md_pl, 'Truha') > 0 OR instr(body_md_pl, 'Truhy') > 0 OR instr(body_md_pl, 'Trucha') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET title_fr = replace(replace(replace(replace(replace(title_fr, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy')
WHERE (instr(title_fr, 'Trukh') > 0 OR instr(title_fr, 'Truha') > 0 OR instr(title_fr, 'Truhy') > 0 OR instr(title_fr, 'Trucha') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET excerpt_fr = replace(replace(replace(replace(replace(excerpt_fr, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy')
WHERE (instr(excerpt_fr, 'Trukh') > 0 OR instr(excerpt_fr, 'Truha') > 0 OR instr(excerpt_fr, 'Truhy') > 0 OR instr(excerpt_fr, 'Trucha') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET body_md_fr = replace(replace(replace(replace(replace(body_md_fr, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy')
WHERE (instr(body_md_fr, 'Trukh') > 0 OR instr(body_md_fr, 'Truha') > 0 OR instr(body_md_fr, 'Truhy') > 0 OR instr(body_md_fr, 'Trucha') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET title_ja = replace(replace(replace(replace(replace(replace(replace(title_ja, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy'), 'トルハ・ウクライナ', 'Truexa Ukraina'), 'トルハ', 'Truexa')
WHERE (instr(title_ja, 'Trukh') > 0 OR instr(title_ja, 'Truha') > 0 OR instr(title_ja, 'Truhy') > 0 OR instr(title_ja, 'Trucha') > 0 OR instr(title_ja, 'トルハ') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET excerpt_ja = replace(replace(replace(replace(replace(replace(replace(excerpt_ja, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy'), 'トルハ・ウクライナ', 'Truexa Ukraina'), 'トルハ', 'Truexa')
WHERE (instr(excerpt_ja, 'Trukh') > 0 OR instr(excerpt_ja, 'Truha') > 0 OR instr(excerpt_ja, 'Truhy') > 0 OR instr(excerpt_ja, 'Trucha') > 0 OR instr(excerpt_ja, 'トルハ') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET body_md_ja = replace(replace(replace(replace(replace(replace(replace(body_md_ja, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy'), 'トルハ・ウクライナ', 'Truexa Ukraina'), 'トルハ', 'Truexa')
WHERE (instr(body_md_ja, 'Trukh') > 0 OR instr(body_md_ja, 'Truha') > 0 OR instr(body_md_ja, 'Truhy') > 0 OR instr(body_md_ja, 'Trucha') > 0 OR instr(body_md_ja, 'トルハ') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
UPDATE articles SET cover_crop_data = replace(replace(replace(replace(replace(cover_crop_data, 'Trukha', 'Truexa'), 'Truha', 'Truexa'), 'Trucha', 'Truexa'), 'Trukhy', 'Truexy'), 'Truhy', 'Truexy')
WHERE (instr(cover_crop_data, 'Trukh') > 0 OR instr(cover_crop_data, 'Truha') > 0 OR instr(cover_crop_data, 'Truhy') > 0 OR instr(cover_crop_data, 'Trucha') > 0)
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = '0045_truexa_spelling');
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('0045_truexa_spelling');
