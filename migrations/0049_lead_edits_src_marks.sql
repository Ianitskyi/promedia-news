-- Відбитки файлів (article_src) для 15 старих новин, у яких 01.01.2027 поправили лід одразу в D1
-- (scripts/split-long-leads.mjs і scripts/restore-leads.mjs), а відбитки не записали. Через це скрипт публікації
-- помилково писав «правки НЕ потрапили на сайт». 02.01.2027 українські тексти файлів звірено з живими сторінками: збігаються.
-- Тексти, updated_at і revision не змінюються. Повторний запуск нічого не робить.
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('article_src:u-prazi-sotni-tysiach-liudei-protestuvaly-proty-zminy-finansuvannia-suspilnykh-media:f1421599d3cb06386ba3ebba0fae6bee2519354e8d46ad05fa5b268dc634b0ce');
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('article_src:bezpechna-gavan-stypendiia-v-amsterdami-dlia-zhurnalistiv:9c5afbcdc9474a53e0444944abe76c6156d47ace709afbbf692ac413360ac8fb');
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('article_src:novyi-chernihiv-druhyi-rik-bez-biudzhetnykh-hroshei-na-zarplaty:311b4c386efdbc862ec453cdcce3eb59f9ce6290609385f631afb1708a7c0636');
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('article_src:vydavets-daily-mail-uviishov-do-nato-novyn-proty-bezkontrolnoho-shi:0c568d79d365e07e4b39a8e52c64e52040c987065924f79835e0d14cb8c9308f');
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('article_src:minkult-ukrainy-proponuie-zbilshyty-pidtrymku-pryfrontovykh-media:1f1b6504329201225a0eae4b92e40d7c9ba140e379898971f081ca552d258d4f');
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('article_src:zhurnalisty-reuters-pohrozhuiut-straikom-cherez-shi-ta-zarplaty:01699b8f3049537a8c5d60b51c890cdd34bd7e9ac4f4d0ecd50f2af14dfcef3e');
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('article_src:yevroparlament-zaklykav-chekhiiu-pereghlianuty-reformu-suspilnykh-media:cafa0742559a7ff8b93d8dc5d82ae2c6ccc07215da19368f2edb4e11a095c6d6');
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('article_src:derzhportal-vidkrytykh-danykh-ne-pratsiuvav-mintsyfry-povidomylo-pro-onovlennia:1e1ee0c499301ca0227ab17ae3dfa7c44e14403a9f86166c2b878522021ccc11');
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('article_src:sbu-vidmovylasia-pokazaty-zhurnalistam-deklaratsiiu-henerala:85d4dc20becc948ae4b9e793bfcc6874b64e5b0f9adc4b289caece06f6d11983');
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('article_src:yunesko-i-wan-ifra-hotuiut-dlia-redaktsii-posibnyk-z-vidpovidalnoho-shi:19f3767dde19573f65f146da01fcb1bec21f41869bc3456a55f84e7d31c5863d');
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('article_src:charli-bekket-zhurnalistyka-yaku-robliat-liudy-stane-premialnym-produktom:4803b9ed7197c0e874d6a511a96eb7198e1557a87bc25f16a01d7e1b7d611263');
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('article_src:biznes-platnykh-rozsylok-spovilniuietsia:e388316ec0d6521f9e83d4d6f62cbc219084ab279240ca4490a8b50a25d0f723');
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('article_src:redaktsii-bez-zhurnalistiv-yak-pratsiuiut-media-na-shi-ahentakh:6c58845bb33ccf16eab7d5e507e90cce003f227d22b15d8aff922df454d6efee');
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('article_src:rivnist-na-paperi-ie-protsedur-brakuie:b358a280badee71eb6ec0db2dfcad73076168fbae92a640e86db7d7a30125113');
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('article_src:zlyti-faily-propahandysta-duhana:266529dd717cda09fa75c5a1868805f00ca8ffa69e843c659f31da06cac8742d');
