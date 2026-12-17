/* =========================================================
   SUSHI CITY — каталог меню 2026 и логика корзины
   ========================================================= */

document.documentElement.classList.add("js");

const SEED_DOC = {"version":202621,"updatedAt":"2026-12-03T00:31:00.000Z","updatedBy":"sushicity","config":{"whatsapp":"77076823050","instagram":"https://www.instagram.com/sushicity_almaty/","address":"Алматы · Доставка и самовывоз","tagline":"Суши, роллы, пицца и выгодные сеты","footerText":"Заказы принимаем онлайн и через WhatsApp.\nУсловия и время доставки уточняются при подтверждении заказа.\nРаботаем ежедневно 11:00–00:00 · Халал."},"categories":[{"id":"sets","title":"Сеты","sub":"Готовые наборы для ужина, семьи и компании","img":"img/cat_sets.jpg","note":"Сеты готовятся под заказ. В большинство наборов входит напиток в подарок.","items":[{"uid":"set-populyarny","name":"Популярный Сет","tag":"Хит","weight":"20 шт","price":3890,"img":"img/set_popular.jpg","lines":["Роллы: Филадельфия Лайт (5 шт), Гейша (5 шт), Ясай запеченный (5 шт), Цезарь ролл (5 шт)","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Сбалансированный набор из популярных холодных и запечённых роллов с напитком в подарок."},{"uid":"set-topovy","name":"Топовый Сет","tag":"Хит","weight":"10 шт + пицца","price":4890,"img":"img/set_topovy.jpg","lines":["Роллы: Цезарь запеченный","Пицца: Маргарита с помидорами","Фри средняя, Наггетсы (5 шт)","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Комбо с запечённым роллом Цезарь, пиццей 33 см, фри и наггетсами."},{"uid":"set-arigato","name":"Аригато Сет","tag":"Хит","weight":"40 шт + 2 пиццы","price":9390,"img":"img/set_arigato.jpg","lines":["Роллы: Филадельфия Лайт, Банзай темпура, Сяке маки, Каппа маки","Пицца: 4 сезона, Маргарита классик","Кола 1 л"],"desc":"Большой праздничный набор с 4 видами роллов, двумя пиццами 33 см и Колой 1 л."},{"uid":"set-zhaqyn","name":"Жақын Сет","tag":"Новинка","weight":"40 шт + пицца","price":8590,"img":"img/set_zhaqyn.jpg","lines":["Роллы: Филадельфия Лайт, Цезарь запеченный, Жареный с сыром, Бонито","Пицца: 4 сезона","Крылья (8 шт)","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Фирменный набор с четырьмя роллами, пиццей 4 сезона и хрустящими крылышками."},{"uid":"set-samurai","name":"Самурай Сет","tag":"Хит","weight":"40 шт + пицца","price":7890,"img":"img/set_samurai.jpg","lines":["Роллы: Филадельфия Лайт, Запеченный Ясай, Цезарь, Банзай","Пицца: Маргарита","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"40 роллов (холодные, запечённый и темпура), пицца Маргарита 33 см и напиток 0,5 л."},{"uid":"set-fuji","name":"Фудзи Сет","weight":"20 шт","price":2690,"img":"img/set_fuji.jpg","lines":["Роллы: Цезарь (10 шт)","Сяке маки (5 шт)","Каппа маки (5 шт)"],"desc":"Лёгкий и выгодный набор из ролла Цезарь и классических маки."},{"uid":"set-baked","name":"Запеченный Сет","weight":"20 шт","price":3590,"img":"img/set_baked.jpg","lines":["Роллы: Тори Хот, Запеченный с крабом (5 шт), Киноки (5 шт)","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Тёплый сет из запечённых роллов под сливочной и спайс-шапочкой."},{"uid":"set-fried","name":"Жареный Сет","weight":"20 шт","price":3590,"img":"img/set_fried.jpg","lines":["Роллы: Цезарь, Банзай ролл (5 шт), Темпура лосось (5 шт)","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Хрустящие жареные темпура роллы с фирменным соусом."},{"uid":"set-vkusnyashka","name":"Вкусняшка Сет","weight":"30 шт","price":3990,"img":"img/set_vkusnyashka.jpg","lines":["Роллы: Цезарь, Ясай запеченный, Каппа маки (5 шт), Сяке маки (5 шт)","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Разнообразный сет на 30 кусочков с холодными, запечённым роллом и маки."},{"uid":"set-lyubimy","name":"Любимый Сет","weight":"10 шт + пицца","price":4890,"img":"img/set_lyubimy.jpg","lines":["Роллы: Цезарь","Пицца: Пепперони","Наггетсы (5 шт), Фри","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Пицца Пепперони 33 см, ролл Цезарь, наггетсы, фри и напиток 0,5 л."},{"uid":"set-tempura-assorti","name":"Темпура Ассорти Сет","weight":"30 шт","price":4990,"img":"img/set_tempura_assorti.jpg","lines":["Роллы: Темпура лосось, Темпура эби, Цезарь темпура","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Три полных ролла в хрустящей панировке темпура — с лососем, креветкой и цыплёнком."},{"uid":"set-velikolepny","name":"Великолепный Сет","weight":"10 шт + пицца","price":5090,"img":"img/set_velikolepny.jpg","lines":["Роллы: Американо","Пицца: Пепперони","Наггетсы (5 шт)","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Тёплый темпура ролл Американо, пицца Пепперони 33 см и наггетсы."},{"uid":"set-na-dvoih","name":"На двоих Сет","weight":"20 шт + пицца","price":5190,"img":"img/set_na_dvoih.jpg","lines":["Роллы: Цезарь, Калифорния с сыром","Пицца: Пепперони","Фри средняя","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Оптимальный ужин для двоих: 20 роллов, пицца Пепперони, фри и напиток."},{"uid":"set-happy","name":"Хэппи Сет","weight":"10 шт + пицца","price":5590,"img":"img/set_happy.jpg","lines":["Роллы: Цезарь","Пицца: Пепперони","Крылышки (8 шт), Фри","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Сытный набор для любителей хрустящей курочки, пиццы и роллов."},{"uid":"set-kapriz","name":"Каприз Сет","weight":"20 шт + пицца","price":5690,"img":"img/set_kapriz.jpg","lines":["Роллы: Филадельфия Лайт (5 шт), Гейша (5 шт), Ясай запеченный (5 шт), Цезарь (5 шт)","Пицца: Маргарита / Пепперони (половинки)","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Ассорти из 4 вкусов роллов и двойной пиццы Маргарита/Пепперони."},{"uid":"set-appetitny","name":"Аппетитный Сет","weight":"Пицца + крылья 12 шт","price":6190,"img":"img/set_appetitny.jpg","lines":["Пицца: Пепперони","Крылья (12 шт)","Фри, Наггетсы (5 шт)","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Горячий хрустящий набор без роллов: Пепперони 33 см, 12 крыльев, фри и наггетсы."},{"uid":"set-haipovy","name":"Хайповый Сет","weight":"20 шт + пицца","price":6590,"img":"img/set_haipovy.jpg","lines":["Роллы: Цезарь, Банзай","Пицца: Маргарита классик","Крылышки (8 шт), Фри","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"20 роллов, пицца Маргарита классик, 8 крыльев и картофель фри."},{"uid":"set-mix","name":"Микс Сет","weight":"30 шт + пицца","price":6590,"img":"img/set_mix.jpg","lines":["Роллы: Филадельфия Лайт, Цезарь, Каппа маки","Пицца: Пепперони","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"30 классических и холодных роллов вместе с пиццей Пепперони 33 см."},{"uid":"set-polovinki","name":"Половинки Сет","weight":"20 шт + 2 половинки пицц","price":7090,"img":"img/set_polovinki.jpg","lines":["Роллы: Филадельфия Лайт (5 шт), Цезарь (5 шт), Ясай запеченный (5 шт), Техас (5 шт)","Пиццы-половинки: Маргарита/Пепперони и Грибная/Челентано","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Четыре вкуса роллов и сразу четыре вкуса пиццы в половинках."},{"uid":"set-luchshiy","name":"Лучший Сет","weight":"20 шт + пицца","price":7190,"img":"img/set_luchshiy.jpg","lines":["Роллы: Филадельфия Лайт, Темпура лосось","Пицца: 4 сезона","Фри","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Филадельфия Лайт, лосось в темпуре, пицца 4 сезона и хрустящий фри."},{"uid":"set-mnogo-vkusa","name":"Много Вкуса Сет","weight":"20 шт + пицца","price":7290,"img":"img/set_mnogo_vkusa.jpg","lines":["Крылья в кисло-сладком соусе (8 шт)","Роллы: Темпура лосось, Цезарь запеченный","Пицца: Пепперони, Фри средняя","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Яркое сочетание крыльев в кисло-сладкой глазури, тёплых роллов и Пепперони."},{"uid":"set-favorit","name":"Фаворит Сет","weight":"40 шт + пицца","price":7390,"img":"img/set_favorit.jpg","lines":["Роллы: Цезарь, Цезарь запеченный, Темпура лосось, Жареный с сыром","Пицца: Пепперони","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"40 роллов на любой вкус и пицца Пепперони 33 см с подарком."},{"uid":"set-tradicionny","name":"Традиционный Сет","weight":"50 шт","price":7790,"img":"img/set_tradicionny.jpg","lines":["Роллы: Филадельфия, Бонито, Калифорния с сыром, Каппа маки, Цезарь запеченный","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Чистый суши-сет на 50 кусочков для ценителей классических роллов."},{"uid":"set-sytny","name":"Сытный Сет","weight":"20 шт + 2 пиццы","price":8190,"img":"img/set_sytny.jpg","lines":["Роллы: Цезарь, Темпура с лососем","Пицца: Франческо, Маргарита классик","Сырные палочки, Фри","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Две пиццы 33 см, 20 роллов, сырные палочки и картофель фри."},{"uid":"set-prazdnichny","name":"Праздничный Сет","tag":"Для компании","weight":"60 шт + Кола 1 л","price":8890,"img":"img/set_prazdnichny.jpg","lines":["Роллы: Филадельфия Лайт, Калифорния краб, Тори Хот, Ясай темпура, Сяке маки, Каппа маки","Кола 1 л"],"desc":"Большой суши-сет на 60 кусочков с Колой 1 л в комплекте."},{"uid":"set-studenchesky","name":"Студенческий Сет","weight":"50 шт + пицца","price":9190,"img":"img/set_studenchesky.jpg","lines":["Роллы: Филадельфия Лайт, Мистер Крабс, Ясай запеченный, Цезарь, Каппа маки","Пицца: Пепперони","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"50 роллов, Пепперони 33 см и 0,5 л напитка в подарок."},{"uid":"set-new-york","name":"Нью-Йорк Сет","weight":"50 шт + 2 пиццы","price":9490,"img":"img/set_new_york.jpg","lines":["Роллы: Филадельфия Лайт, Цезарь, Жареный с сыром, Мистер Крабс, Каппа маки","Пицца: Маргарита, Ветчина и грибы","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"50 разнообразных роллов и две пиццы 33 см для компании."},{"uid":"set-fudziyama","name":"Фудзияма Сет","weight":"70 шт + Кола 1 л","price":10190,"img":"img/set_fudziyama.jpg","lines":["Роллы: Филадельфия Лайт, Цезарь ролл, Калифорния с сыром, Мистер Крабс, Темпура лосось, Ролл жареный с сыром, Каппа маки","Кола 1 л"],"desc":"70 роллов семи видов от классики до темпуры + Кола 1 л."},{"uid":"set-dlya-druzei","name":"Для Друзей Сет","tag":"Для компании","weight":"50 шт + 2 пиццы","price":10290,"img":"img/set_dlya_druzei.jpg","lines":["Роллы: Филадельфия Лайт, Аляска, Бонито, Цезарь, Ясай темпура","Пицца: Маргарита, Грибная","Кола 1 л"],"desc":"Отличный выбор на встречу друзей: 50 роллов, две пиццы и Кола 1 л."},{"uid":"set-rim","name":"Рим Сет","tag":"Только пиццы","weight":"8 пицц","price":12690,"img":"img/set_rim.jpg","lines":["Пицца: Маргарита, Пепперони (2 шт), 4 сезона, Сырный цыпленок, Болоньезе, Ветчина и грибы, Маргарита с помидорами","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Сразу 8 горячих пицц 33 см на большой праздник или корпоратив."},{"uid":"set-semeyny","name":"Семейный Сет","tag":"Для семьи","weight":"50 шт + 2 пиццы","price":14390,"img":"img/set_semeyny.jpg","lines":["Роллы: Филадельфия, Цезарь запеченный, Мистер Крабс, Темпура лосось, Каппа маки","Пицца: Пепперони, 4 сезона","Крылышки (12 шт), Фри, Наггетсы","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"Полноценный семейный ужин: 50 роллов, 2 пиццы, крылья, фри и наггетсы."},{"uid":"set-na-kompaniyu","name":"На Компанию Сет","tag":"Для компании","weight":"70 шт + 2 пиццы","price":15490,"img":"img/set_na_kompaniyu.jpg","lines":["Роллы: Филадельфия Лайт, Цезарь, Цезарь запеченный, Кунжутик, Калифорния краб, Ясай запеченный, Темпура лосось","Пицца: Пепперони, 4 сезона","Крылышки (12 шт), Фри","Компот 0,5 л / Каркаде 0,5 л в подарок"],"desc":"70 роллов, 2 пиццы 33 см, 12 крылышек и фри для большой компании."},{"uid":"set-sushi-city","name":"Суши Сити Сет","tag":"Фирменный","weight":"100 шт + 3 пиццы","price":17990,"img":"img/set_sushi_city.jpg","lines":["Роллы: Филадельфия Лайт, Эконом, Цезарь, Аляска, Темпура лосось, Жареный с сыром, Калифорния краб, Ясай запеченный, Каппа, Сяке маки","Пицца: Маргарита, Пепперони, 4 сезона","Кола 1 л, Компот 1 л / Каркаде 1 л в подарок"],"desc":"Фирменный сет: 100 роллов и 3 большие пиццы 33 см с напитками."},{"uid":"set-sushi-city-big","name":"Суши Сити BIG Сет","tag":"Максимальный","weight":"100 шт + 4 пиццы","price":23300,"img":"img/set_sushi_city_big.jpg","lines":["Пицца: Пепперони, 4 сезона, Маргарита, Болоньезе","Роллы: Филадельфия Лайт (20 шт), Темпура лосось, Цезарь, Цезарь запеченный, Банзай, Калифорния краб, Кани, Каппа, Ясай запеченный","Крылышки (16 шт), Фри, Наггетсы","Кола 1 л, Компот 1 л / Каркаде 1 л в подарок"],"desc":"Максимальный банкетный набор на любое мероприятие и торжество."}]},{"id":"cold-rolls","title":"Роллы холодные","sub":"Филадельфия, Дракон, Калифорния и фирменные роллы","img":"img/cat_cold_rolls.jpg","items":[{"uid":"cold-fila-light","name":"Филадельфия Лайт","tag":"Хит","weight":"10 шт","price":2390,"img":"img/roll_philadelphia_light.jpg","desc":"Лосось, сыр сливочный, огурец."},{"uid":"cold-fila-econom","name":"Филадельфия Эконом","weight":"10 шт","price":2050,"img":"img/roll_philadelphia_econom.jpg","desc":"Лосось, сыр сливочный, огурец."},{"uid":"cold-fila-classic","name":"Филадельфия Классик","tag":"Классика","weight":"10 шт","price":3390,"img":"img/roll_philadelphia_classic.jpg","desc":"Лосось, сыр сливочный."},{"uid":"cold-fila-lux","name":"Филадельфия Люкс","tag":"Люкс","weight":"10 шт","price":3990,"img":"img/roll_philadelphia_lux.jpg","desc":"Лосось, сыр сливочный, икра тобико."},{"uid":"cold-fila-grill","name":"Филадельфия Гриль","weight":"10 шт","price":2490,"img":"img/roll_philadelphia_grill.jpg","desc":"Лосось, сыр сливочный, огурец, унаги соус."},{"uid":"cold-mr-krabs","name":"Мистер Крабс","weight":"10 шт","price":1890,"img":"img/roll_mr_krabs.jpg","desc":"Крабовый микс, огурец, спайс соус, кунжут."},{"uid":"cold-geisha","name":"Гейша","weight":"10 шт","price":1890,"img":"img/roll_geisha.jpg","desc":"Лосось, сыр сливочный, огурец."},{"uid":"cold-hokkaido","name":"Хоккайдо","weight":"10 шт","price":2190,"img":"img/roll_hokkaido.jpg","desc":"Лосось, сыр сливочный, огурец, кунжут."},{"uid":"cold-canada","name":"Канада","weight":"10 шт","price":2390,"img":"img/roll_canada.jpg","desc":"Угорь, сыр, унаги соус, кунжут, огурец."},{"uid":"cold-texas","name":"Техас","weight":"10 шт","price":2190,"img":"img/roll_texas.jpg","desc":"Жареный лосось в соусе терияки, крабовый микс, икра тобико, салатный лист, спайс соус."},{"uid":"cold-alaska","name":"Аляска","weight":"10 шт","price":1890,"img":"img/roll_alaska.jpg","desc":"Жареный лосось в соусе терияки, огурец, кунжут."},{"uid":"cold-kunzhutik","name":"Кунжутик ролл","weight":"10 шт","price":1290,"img":"img/roll_kunzhutik.jpg","desc":"Кунжут, сыр сливочный, огурец."},{"uid":"cold-bonito","name":"Бонито","weight":"10 шт","price":1850,"img":"img/roll_bonito.jpg","desc":"Жареный лосось в соусе терияки, огурец, сливочный сыр, спайс соус, стружка тунца."},{"uid":"cold-dragon","name":"Дракон","tag":"Хит","weight":"10 шт","price":2690,"img":"img/roll_dragon.jpg","desc":"Крабовый микс, копчёный угорь, огурец, унаги соус, кунжут."},{"uid":"cold-duet","name":"Дуэт ролл","weight":"10 шт","price":2590,"img":"img/roll_duet.jpg","desc":"Угорь, лосось, сыр, огурец, унаги соус, кунжут."},{"uid":"cold-cheese","name":"Чиз ролл","weight":"10 шт","price":1690,"img":"img/roll_cheese.jpg","desc":"Сыр чеддер, сливочный сыр, куриное филе, огурец, помидор."},{"uid":"cold-california-maki","name":"Калифорния маки","img":"img/roll_california_maki.jpg","pickerTitle":"Выберите начинку:","desc":"Огурец, икра тобико, спайс соус.","variants":[{"name":"С сыром","weight":"10 шт","price":1590},{"name":"С крабом","weight":"10 шт","price":1890},{"name":"С креветкой","weight":"10 шт","price":2090}]}]},{"id":"baked-rolls","title":"Роллы запечённые","sub":"Горячие запечённые роллы под сырной и спайс-шапочкой","img":"img/cat_baked_rolls.jpg","items":[{"uid":"baked-kinoki","name":"Киноки","weight":"10 шт","price":2190,"img":"img/baked_kinoki.jpg","desc":"Лосось, огурец, сыр, унаги соус, кунжут, спайс соус."},{"uid":"baked-ebiyama","name":"Эбияма","weight":"10 шт","price":2190,"img":"img/baked_ebiyama.jpg","desc":"Креветка, сыр, огурец, икра тобико, спайс соус, унаги соус, кунжут."},{"uid":"baked-yasai","name":"Ясай запеченный","weight":"10 шт","price":1890,"img":"img/baked_yasai.jpg","desc":"Огурец, помидор, сыр, спайс соус, салатный лист."},{"uid":"baked-caesar","name":"Цезарь запеченный","tag":"Хит","weight":"10 шт","price":2190,"img":"img/baked_caesar.jpg","desc":"Сливочный сыр, цыпленок, огурец, помидор, унаги соус, кунжут, спайс соус."},{"uid":"baked-tori-hot","name":"Тори Хот","weight":"10 шт","price":1990,"img":"img/baked_tori_hot.jpg","desc":"Цыпленок, сыр, огурец, помидор, спайс соус, унаги соус, кунжут."},{"uid":"baked-fila","name":"Филадельфия запеченная","tag":"Хит","weight":"10 шт","price":2690,"img":"img/baked_philadelphia.jpg","desc":"Лосось, сыр сливочный, огурец, спайс соус."},{"uid":"baked-krab","name":"Запеченный с крабом","weight":"10 шт","price":1890,"img":"img/baked_krab.jpg","desc":"Крабовый микс, огурец, спайс соус, унаги, кунжут."},{"uid":"baked-vulcan","name":"Вулкан","weight":"10 шт","price":2590,"img":"img/baked_vulcan.jpg","desc":"Лосось, угорь, огурец, спайс соус, кунжут, сыр сливочный."},{"uid":"baked-murakami","name":"Мураками","weight":"10 шт","price":2290,"img":"img/baked_murakami.jpg","desc":"Лосось, крабовый микс, кунжут, огурец, икра тобико, спайс соус, сыр, унаги соус."}]},{"id":"tempura-rolls","title":"Роллы жареные и суши-бургеры","sub":"Хрустящая панировка темпура и сытные суши-бургеры","img":"img/cat_tempura_rolls.jpg","items":[{"uid":"tempura-salmon","name":"Темпура лосось","tag":"Хит","weight":"10 шт","price":1950,"img":"img/tempura_salmon.jpg","desc":"Лосось, сыр, соус унаги, огурец, кунжут."},{"uid":"tempura-ebi","name":"Эби темпура","weight":"10 шт","price":1990,"img":"img/tempura_ebi.jpg","desc":"Креветка, сыр, унаги соус, чесночный соус, огурец, кунжут."},{"uid":"tempura-unagi","name":"Унаги темпура","weight":"10 шт","price":1990,"img":"img/tempura_unagi.jpg","desc":"Угорь, сыр, унаги соус, огурец, кунжут."},{"uid":"tempura-banzai","name":"Банзай","weight":"10 шт","price":1890,"img":"img/tempura_banzai.jpg","desc":"Крабовый микс, огурец, унаги соус, кунжут."},{"uid":"tempura-cheese","name":"Жареный с сыром","weight":"10 шт","price":1590,"img":"img/tempura_cheese.jpg","desc":"Сыр, унаги соус, кунжут, огурец."},{"uid":"tempura-yasai","name":"Ясай темпура","weight":"10 шт","price":1790,"img":"img/tempura_yasai.jpg","desc":"Огурец, помидор, паприка, сыр, унаги соус, кунжут."},{"uid":"tempura-americano","name":"Американо","weight":"10 шт","price":2090,"img":"img/tempura_americano.jpg","desc":"Лосось, сыр, угорь, унаги соус, кунжут, огурец."},{"uid":"tempura-caesar","name":"Цезарь темпура","weight":"10 шт","price":1890,"img":"img/tempura_caesar.jpg","desc":"Сливочный сыр, цыпленок, огурец, помидор, унаги соус, кунжут."},{"uid":"sushi-burger-salmon","name":"Суши-бургер Лосось","tag":"Новинка","weight":"1 шт","price":2490,"img":"img/sushi_burger_salmon.jpg","desc":"Хрустящий рис в панировке с филе лосося, сливочным сыром, огурцом и соусами."},{"uid":"sushi-burger-chicken","name":"Суши-бургер Курица","tag":"Новинка","weight":"1 шт","price":2190,"img":"img/sushi_burger_chicken.jpg","desc":"Хрустящий суши-бургер с куриным филе, сливочным сыром и свежим огурцом."}]},{"id":"classic-sushi","title":"Маки, нигири и суши гриль","sub":"Классические маки, нигири и запечённые суши гриль","img":"img/cat_classic_sushi.jpg","items":[{"uid":"sushi-ebi","name":"Суши с креветкой","weight":"2 шт","price":1300,"img":"img/sushi_ebi.jpg","desc":"Классические нигири с тигровой креветкой."},{"uid":"sushi-salmon","name":"Суши с лососем","weight":"2 шт","price":1300,"img":"img/sushi_salmon.jpg","desc":"Классические нигири со свежим лососем."},{"uid":"sushi-unagi","name":"Суши с угрем","weight":"2 шт","price":1300,"img":"img/sushi_unagi.jpg","desc":"Классические нигири с копчёным угрём и соусом унаги."},{"uid":"sushi-grill","name":"Суши гриль (Гунканы)","img":"img/sushi_grill.jpg","pickerTitle":"Выберите начинку (2 шт):","desc":"Запечённые суши-гунканы с фирменным соусом.","variants":[{"name":"С лососем","weight":"2 шт","price":1190},{"name":"С угрем","weight":"2 шт","price":1100},{"name":"С креветкой","weight":"2 шт","price":1100},{"name":"С крабовым миксом","weight":"2 шт","price":1090}]},{"uid":"maki-crab","name":"Ролл с крабом","weight":"8 шт","price":1300,"img":"img/maki_crab.jpg","desc":"Классический ролл с крабовым миксом."},{"uid":"maki-kappa","name":"Каппа ролл","weight":"8 шт","price":950,"img":"img/maki_kappa.jpg","desc":"Огурец, кунжут."},{"uid":"maki-sake","name":"Саке маки","weight":"8 шт","price":1300,"img":"img/maki_sake.jpg","desc":"Лосось."},{"uid":"maki-unagi","name":"Унаги маки","weight":"8 шт","price":1300,"img":"img/maki_unagi.jpg","desc":"Угорь, кунжут."}]},{"id":"pizza","title":"Пицца 33 см","sub":"Тонкое румяное тесто, халал-ингредиенты и много моцареллы","img":"img/cat_pizza.jpg","items":[{"uid":"pizza-pepperoni","name":"Пепперони","tag":"Хит","weight":"33 см","price":2290,"img":"img/pizza_pepperoni.jpg","desc":"Сыр моцарелла, фирменный соус, колбаса п/к (халал)."},{"uid":"pizza-margarita","name":"Маргарита классик","weight":"33 см","price":1790,"img":"img/pizza_margarita.jpg","desc":"Сыр моцарелла, фирменный соус."},{"uid":"pizza-margarita-tomato","name":"Маргарита с помидорами","weight":"33 см","price":1990,"img":"img/pizza_margarita_tomato.jpg","desc":"Сыр моцарелла, фирменный соус, помидоры."},{"uid":"pizza-mushroom","name":"Грибная","weight":"33 см","price":2050,"img":"img/pizza_mushroom.jpg","desc":"Фирменный соус, грибы шампиньоны, сыр моцарелла."},{"uid":"pizza-ham-mushroom","name":"Ветчина и грибы","weight":"33 см","price":2290,"img":"img/pizza_ham_mushroom.jpg","desc":"Сыр моцарелла, фирменный соус, ветчина говяжья (халал), грибы шампиньоны."},{"uid":"pizza-cheese-chicken","name":"Сырный цыпленок","weight":"33 см","price":2490,"img":"img/pizza_cheese_chicken.jpg","desc":"Цыпленок, томаты, сыр моцарелла, сырный соус."},{"uid":"pizza-hawaii","name":"Гавайская","weight":"33 см","price":2390,"img":"img/pizza_hawaii.jpg","desc":"Сыр моцарелла, сливки, куриное филе, болгарский перец, ананас."},{"uid":"pizza-naples","name":"Неаполь (острая)","weight":"33 см","price":2390,"img":"img/pizza_naples.jpg","desc":"Сыр моцарелла, помидоры, фирменный соус, куриное филе, ветчина говяжья (халал), халапеньо."},{"uid":"pizza-francesco","name":"Франческо","weight":"33 см","price":2390,"img":"img/pizza_francesco.jpg","desc":"Сыр моцарелла, фирменный соус, куриное филе, грибы шампиньоны, помидоры."},{"uid":"pizza-bolognese","name":"Болоньезе","weight":"33 см","price":2290,"img":"img/pizza_bolognese.jpg","desc":"Сыр моцарелла, соус болоньезе, говяжий фарш, помидоры."},{"uid":"pizza-4seasons","name":"4 сезона","tag":"Хит","weight":"33 см","price":2390,"img":"img/pizza_4seasons.jpg","desc":"Куриное филе, шампиньоны, фирменный соус, колбаса п/к, ветчина говяжья, говяжье филе, болгарский перец, моцарелла."},{"uid":"pizza-veggie","name":"Вегетарианская","weight":"33 см","price":2290,"img":"img/pizza_veggie.jpg","desc":"Сыр моцарелла, фирменный соус, оливки, томаты, перец, грибы шампиньоны."},{"uid":"pizza-celentano","name":"Челентано","weight":"33 см","price":1990,"img":"img/pizza_celentano.jpg","desc":"Сыр моцарелла, колбаса п/к (халал), говяжья ветчина (халал), корнишоны, фирменный соус."},{"uid":"pizza-4cheese","name":"4 сыра","weight":"33 см","price":2290,"img":"img/pizza_4cheese.jpg","desc":"Сыр моцарелла, сыр гауда, сыр чеддер, сыр пармезан, сливки."},{"uid":"pizza-caesar","name":"Цезарь","weight":"33 см","price":2590,"img":"img/pizza_caesar.jpg","desc":"Куриное филе, салат айсберг, сыр моцарелла, фирменный соус, соус цезарь, пармезан, помидор."},{"uid":"pizza-hunter","name":"Охотничья (острая)","weight":"33 см","price":2490,"img":"img/pizza_hunter.jpg","desc":"Говяжьи сосиски (халал), томаты, маслины, шампиньоны, перец чили."},{"uid":"pizza-bbq","name":"Пицца BBQ","weight":"33 см","price":2450,"img":"img/pizza_bbq.jpg","desc":"Сыр моцарелла, охотничьи сосиски, курица, колбаса п/к (халал), BBQ соус."},{"uid":"pizza-mexico","name":"Мексика (острая)","weight":"33 см","price":2490,"img":"img/pizza_mexico.jpg","desc":"Сыр моцарелла, фирменный соус, говяжье филе, куриное филе, халапеньо, перец болгарский."},{"uid":"pizza-salmon","name":"С семгой","weight":"33 см","price":3090,"img":"img/pizza_salmon.jpg","desc":"Сыр моцарелла, семга, фирменный соус, творожный сыр."},{"uid":"pizza-burger","name":"Пицца-Бургер","tag":"Новинка","weight":"33 см","price":2490,"img":"img/pizza_burger.jpg","desc":"Сыр моцарелла, куриное филе, помидоры, огурцы маринованные, бургерный соус, салатный лист."},{"uid":"pizza-kazy","name":"Пицца «Казы»","tag":"Новинка","weight":"33 см","price":2690,"img":"img/pizza_kazy.jpg","desc":"Сыр моцарелла, казы, красный лук, помидоры, зеленый лук, курт."}]},{"id":"wings-combo","title":"Крылья, стрипсы и комбо","sub":"Хрустящая курочка и выгодные комбо с напитком и фри","img":"img/cat_wings_combo.jpg","items":[{"uid":"wings-classic","name":"Крылья хрустящие","tag":"Хит","img":"img/wings_bucket.jpg","pickerTitle":"Выберите количество крыльев:","desc":"Сочные куриные крылья в фирменной хрустящей панировке.","variants":[{"name":"5 шт","weight":"5 шт","price":1290},{"name":"8 шт","weight":"8 шт","price":1790},{"name":"12 шт","weight":"12 шт","price":2690},{"name":"16 шт","weight":"16 шт","price":3490},{"name":"20 шт","weight":"20 шт","price":4290},{"name":"25 шт","weight":"25 шт","price":5190},{"name":"32 шт","weight":"32 шт","price":6290},{"name":"40 шт","weight":"40 шт","price":7690},{"name":"50 шт","weight":"50 шт","price":9290}]},{"uid":"wings-sweet-sour","name":"Крылья в кисло-сладком соусе","img":"img/wings_sweet_sour.jpg","pickerTitle":"Выберите количество крыльев:","desc":"Хрустящие крылышки в насыщенной кисло-сладкой глазури.","variants":[{"name":"5 шт","weight":"5 шт","price":1590},{"name":"8 шт","weight":"8 шт","price":2190},{"name":"12 шт","weight":"12 шт","price":2990},{"name":"16 шт","weight":"16 шт","price":3890},{"name":"20 шт","weight":"20 шт","price":4690},{"name":"25 шт","weight":"25 шт","price":5590}]},{"uid":"chicken-strips","name":"Стрипсы","weight":"5 шт","price":990,"img":"img/chicken_strips.jpg","desc":"Нежное куриное филе полосками в хрустящей панировке."},{"uid":"combo-wings1","name":"Комбо Крылышки 1","weight":"6 шт + фри + кола 0,5 л","price":2890,"img":"img/combo_wings1.jpg","desc":"Крылышки 6 шт, фри, кола 0,5 л. Подается с соусами: сырный, кетчуп и белый."},{"uid":"combo-wings2","name":"Комбо Крылышки 2","weight":"16 шт + фри + кола 1 л","price":4890,"img":"img/combo_wings2.jpg","desc":"Крылышки 16 шт, фри, кола 1 л. Подается с соусами: сырный, кетчуп и белый."},{"uid":"combo-wings3","name":"Комбо Крылышки 3","weight":"25 шт + фри + кола 1 л","price":6390,"img":"img/combo_wings3.jpg","desc":"Крылышки 25 шт, фри, кола 1 л. Подается с соусами: сырный, кетчуп и белый."},{"uid":"combo-crispy","name":"Комбо Криспи","weight":"6 крыльев + 6 стрипсов + фри","price":3390,"img":"img/combo_crispy.jpg","desc":"6 шт крыльев, 6 шт стрипсов, фри стандарт, кетчуп, сырный соус, белый соус."},{"uid":"combo-city-burger","name":"City Чизбургер комбо","tag":"Хит","weight":"Бургер + 2 крыла + фри + кола 0,5","price":3390,"img":"img/combo_city_burger.jpg","desc":"Чизбургер City, крылышки 2 шт, фри, кетчуп, сырный соус, кола 0,5 л."},{"uid":"combo-classic-burger","name":"Чизбургер Классик комбо","weight":"Бургер + 2 крыла + фри + кола 0,5","price":3190,"img":"img/combo_classic_burger.jpg","desc":"Чизбургер классика, крылышки 2 шт, фри, кетчуп, сырный соус, кола 0,5 л."},{"uid":"combo-prince-chicken","name":"Prince Chicken комбо","weight":"Бургер + 2 крыла + фри + кола 0,5","price":2990,"img":"img/combo_prince_chicken.jpg","desc":"Prince Chicken бургер, крылышки 2 шт, фри, кетчуп, сырный соус, кола 0,5 л."},{"uid":"combo-double-burger","name":"Дабл Чизбургер комбо","weight":"2 бургера + 2 фри + кола 1 л","price":4790,"img":"img/combo_double_burger.jpg","desc":"2 чизбургера классик, кола 1 л, 2 средние фри."},{"uid":"combo-kids","name":"Детское комбо","weight":"Фри + наггетсы + сок 0,2 л","price":1690,"img":"img/combo_kids.jpg","desc":"Фри, наггетсы, сок 0,2 л, кетчуп/сырный соус."}]},{"id":"burgers-rolls","title":"Бургеры, степ-роллы и сэндвичи","sub":"Сочные бургеры из 100% говядины и курочки, роллы в тортилье и клабы","img":"img/cat_burgers_rolls.jpg","items":[{"uid":"burger-city","name":"City Чизбургер","weight":"1 шт","price":1890,"img":"img/burger_city.jpg","desc":"Нежная котлета из 100% говядины, соусы: фирменный, сырный, барбекю, томаты, салатный лист, сыр чеддер, лук."},{"uid":"burger-batyr","name":"Батыр Чизбургер","tag":"Двойной","weight":"1 шт","price":2790,"img":"img/burger_batyr.jpg","desc":"Две сочные котлеты из 100% говядины, жареный лук, айсберг, томаты, соус: барбекю, сыр чеддер."},{"uid":"burger-prince","name":"Prince Chicken Бургер","weight":"1 шт","price":1790,"img":"img/burger_prince.jpg","desc":"Нежное куриное филе в панировке, соусы: барбекю, сырный, бургерный, свежие томаты, салатный лист."},{"uid":"burger-classic","name":"Чизбургер Классик","weight":"1 шт","price":1890,"img":"img/burger_classic.jpg","desc":"Сочная котлета из чистого мяса, соусы: кетчуп, майонез, помидоры, соленые огурцы, салат айсберг, сыр чеддер, лук."},{"uid":"step-roll-nuggets","name":"Степ ролл с наггетсами","weight":"1 шт","price":1290,"img":"img/step_roll_nuggets.jpg","desc":"Лепешка тортилья, наггетсы, помидор, огурец, салатный лист, фирменный соус, сыр."},{"uid":"step-roll-chicken","name":"Степ ролл с курицей","weight":"1 шт","price":1290,"img":"img/step_roll_chicken.jpg","desc":"Лепешка тортилья, куриное филе, помидор, огурец, салатный лист, лук, фирменный соус, сыр."},{"uid":"step-roll-bbq","name":"Степ ролл Барбекю","weight":"1 шт","price":1690,"img":"img/step_roll_bbq.jpg","desc":"Говяжья котлета, белый соус, салатный лист, маринованный огурчик, красный лук, сыр, томаты, соус BBQ."},{"uid":"step-roll-strips","name":"Степ ролл со стрипсами","tag":"Новинка","weight":"1 шт","price":1590,"img":"img/step_roll_strips.jpg","desc":"Стрипсы, соленые огурцы, сырный соус, томаты, микс салата, сыр гауда."},{"uid":"club-chicken","name":"Клаб-сэндвич с курицей","weight":"Подается с фри","price":1550,"img":"img/club_chicken.jpg","desc":"Тостовый хлеб, томаты, салатный лист, курица, фирменный соус, сыр чеддер, подается с картофелем фри и кетчупом."},{"uid":"club-tuna","name":"Клаб-сэндвич с тунцом","weight":"Подается с фри","price":1750,"img":"img/club_tuna.jpg","desc":"Тостовый хлеб, майонез, тунец, томаты, сыр, маринованные огурцы, салатный лист, подается с фри."}]},{"id":"hot-bowls","title":"Горячие блюда, супы и салаты","sub":"Паста, лапша удон, рамен, том ям и свежий цезарь","img":"img/cat_hot_bowls.jpg","items":[{"uid":"hot-fettuccine","name":"Фетучини с грибами","img":"img/hot_fettuccine.jpg","pickerTitle":"Выберите добавку:","desc":"Сливочная паста фетучини с шампиньонами.","variants":[{"name":"С курицей","weight":"1 порция","price":1990},{"name":"С говяжьей ветчиной","weight":"1 порция","price":1990}]},{"uid":"hot-udon","name":"Удон с курицей","weight":"1 порция","price":1490,"img":"img/hot_udon.jpg","desc":"Пшеничная лапша удон с курицей и овощами."},{"uid":"hot-tori-teriyaki","name":"Тори Терияки","weight":"1 порция","price":1990,"img":"img/hot_tori_teriyaki.jpg","desc":"Куриное филе в соусе терияки с рисом на гарнир."},{"uid":"salad-caesar","name":"Цезарь с курицей","weight":"1 порция","price":1590,"img":"img/salad_caesar.jpg","desc":"Салат айсберг, куриное филе, пармезан, помидоры, яйцо, соус цезарь, гренки."},{"uid":"hot-teppanyaki","name":"Тепаньяки с курицей","weight":"1 порция","price":1490,"img":"img/hot_teppanyaki.jpg","desc":"Рис, грибы шампиньоны, паприка, цыпленок, яйцо, кунжутное масло, устричный соус."},{"uid":"soup-ramen","name":"Рамен","img":"img/soup_ramen.jpg","pickerTitle":"Выберите вкус:","desc":"Яичная лапша, яйцо, зеленый лук, кунжут, водоросли вакамэ, грибы шиитаке.","variants":[{"name":"С курицей","weight":"1 порция","price":1690},{"name":"Сырный","weight":"1 порция","price":1790},{"name":"Говяжий","weight":"1 порция","price":1890}]},{"uid":"soup-tom-yam-seafood","name":"Том Ям с морепродуктами","tag":"Острый","weight":"С рисом","price":2890,"img":"img/soup_tom_yam_seafood.jpg","desc":"Подается с рисом. Кальмары, креветки, кокосовое молоко, мидии, лосось, паста том ям, шампиньоны, помидоры."},{"uid":"soup-tom-yam-chicken","name":"Том Ям с курицей","weight":"С рисом","price":2590,"img":"img/soup_tom_yam_chicken.jpg","desc":"Подается с рисом. Кокосовое молоко, курица, сыр, паста том ям, шампиньоны, помидоры."}]},{"id":"snacks","title":"Закуски","sub":"Фри, наггетсы, сырные палочки и горячие сеты к фильму","img":"img/cat_snacks.jpg","items":[{"uid":"snack-nuggets","name":"Наггетсы","img":"img/snack_nuggets.jpg","pickerTitle":"Выберите порцию:","desc":"Хрустящие куриные наггетсы.","variants":[{"name":"5 шт","weight":"5 шт","price":650},{"name":"10 шт","weight":"10 шт","price":1290}]},{"uid":"snack-cheese-sticks","name":"Сырные палочки","weight":"1 порция","price":1090,"img":"img/snack_cheese_sticks.jpg","desc":"Хрустящие палочки из тянущегося сыра."},{"uid":"snack-fries","name":"Картофель фри","weight":"Стандарт","price":750,"img":"img/snack_fries.jpg","desc":"Классический хрустящий картофель фри."},{"uid":"snack-cheese-balls","name":"Картофельные шарики","weight":"1 порция","price":790,"img":"img/snack_cheese_balls.jpg","desc":"Нежные картофельные шарики в хрустящей корочке."},{"uid":"snack-croutons","name":"Гренки","weight":"1 порция","price":790,"img":"img/snack_croutons.jpg","desc":"Ржаные гренки с чесночным ароматом."},{"uid":"snack-assorti","name":"Ассорти закусок","tag":"Для компании","weight":"Большое ассорти","price":2790,"img":"img/snack_assorti.jpg","desc":"Фри, наггетсы, крылышки, гренки, сосиски (халал)."},{"uid":"snack-onion-rings","name":"Луковые кольца","weight":"1 порция","price":790,"img":"img/snack_onion_rings.jpg","desc":"Хрустящие луковые кольца (кетчуп или белый соус на выбор)."},{"uid":"snack-potato-wedges","name":"Картофельные дольки","weight":"1 порция","price":690,"img":"img/snack_potato_wedges.jpg","desc":"Пряные золотистые картофельные дольки."}]},{"id":"drinks-sauces","title":"Напитки и соусы","sub":"Холодные напитки, домашние компоты и порционные соусы","img":"img/cat_drinks_sauces.jpg","items":[{"uid":"drink-soda","name":"Кола / Спрайт / Фанта / Фьюсти","img":"img/drink_cola.jpg","pickerTitle":"Выберите напиток и объём:","desc":"Прохладительные газированные напитки и холодный чай.","variants":[{"name":"Кола 0,5 л","weight":"0,5 л","price":490},{"name":"Кола 1 л","weight":"1 л","price":700},{"name":"Спрайт 0,5 л","weight":"0,5 л","price":490},{"name":"Спрайт 1 л","weight":"1 л","price":700},{"name":"Фанта 0,5 л","weight":"0,5 л","price":490},{"name":"Фанта 1 л","weight":"1 л","price":700},{"name":"Фьюсти 0,5 л","weight":"0,5 л","price":490},{"name":"Фьюсти 1 л","weight":"1 л","price":700}]},{"uid":"drink-manana","name":"Манана 1 л","weight":"1 л","price":700,"img":"img/drink_manana.jpg","desc":"Освежающий напиток Манана 1 л."},{"uid":"drink-kids-juice","name":"Детский сок 0,2 л","weight":"0,2 л","price":390,"img":"img/drink_kids_juice.jpg","desc":"Фруктовый детский сок с трубочкой."},{"uid":"drink-kompot","name":"Компот / Каркаде 1 л","img":"img/drink_kompot.jpg","pickerTitle":"Выберите напиток (1 л):","desc":"Охлаждённый домашний компот или каркаде.","variants":[{"name":"Компот 1 л","weight":"1 л","price":490},{"name":"Каркаде 1 л","weight":"1 л","price":490}]},{"uid":"sauces-150","name":"Соус на выбор","img":"img/sauce_cups.jpg","pickerTitle":"Выберите соус (150 ₸):","desc":"Дополнительные порционные соусы к пицце, суши и закускам.","variants":[{"name":"Сырный","weight":"1 шт","price":150},{"name":"Чесночный","weight":"1 шт","price":150},{"name":"Терияки","weight":"1 шт","price":150},{"name":"Барбекю","weight":"1 шт","price":150},{"name":"Кетчуп","weight":"1 шт","price":150},{"name":"Белый","weight":"1 шт","price":150},{"name":"Спайс","weight":"1 шт","price":150},{"name":"Унаги","weight":"1 шт","price":150},{"name":"Соевый соус","weight":"1 шт","price":150}]}]}]};

const STORAGE_KEYS = {
  doc: "sushicity-menu-doc-v1",
  cart: "sushicity-cart-v1",
  checkout: "sushicity-checkout-v1",
};

function resolveImg(src) {
  const s = String(src || "").trim();
  const prefix = window.SUSHI_CITY_ASSET_PREFIX || "/img/";
  if (!s) return `${prefix}logo-badge.svg`;
  if (/^(https?:|data:|blob:)/i.test(s)) return s;
  let out = s.startsWith("/") ? s : (s.startsWith("img/") ? `${prefix}${s.slice(4)}` : `${prefix}${s}`);
  if (/\.(jpg|jpeg|png|webp)$/i.test(out) && !out.includes("?")) {
    out += "?v=202621";
  }
  return out;
}

let CONFIG = {
  whatsapp: "77076823050",
  instagram: "https://www.instagram.com/sushicity_almaty/",
  address: "Алматы · Доставка и самовывоз",
};
let MENU = [];
let ITEMS = {};
let cart = {};
let cartLoaded = false;
let supabaseClient = null;
let supabaseInitPromise = Promise.resolve(null);
let modalState = {
  itemId: null,
  variantIdx: 0,
  qty: 1,
};
let currentDocDigest = "";
let listenersBound = false;
let heroObs = null;
let secObs = null;
let revealObs = null;
let slotsExpanded = false;
let statusInterval = null;
let searchQuery = "";

const GIFT_THRESHOLD = 3000;
const DELIVERY_ZONES = [
  { id: "asyl_arman", name: "ЖК Асыл Арман", fee: 0, eta: "30–40 мин днём · 40–60 мин вечером и в выходные" },
  { id: "near_300", name: "Рядом с ЖК Асыл Арман", fee: 300, eta: "40–60 мин днём · 60–90 мин вечером и в выходные" },
  { id: "obshaga", name: "Общага", fee: 500, eta: "40–60 мин днём · 60–90 мин вечером и в выходные" },
  { id: "irgeli", name: "Иргели", fee: 700, eta: "40–60 мин днём · 60–90 мин вечером и в выходные" },
  { id: "kemertogan", name: "Кемертоган", fee: 700, eta: "40–60 мин днём · 60–90 мин вечером и в выходные" },
  { id: "abay", name: "Абай", fee: 1000, eta: "40–60 мин днём · 60–90 мин вечером и в выходные" },
  { id: "koksay", name: "Коксай", fee: 1000, eta: "40–60 мин днём · 60–90 мин вечером и в выходные" },
  { id: "rayymbek", name: "Райымбек", fee: 1000, eta: "40–60 мин днём · 60–90 мин вечером и в выходные" },
  { id: "altyn_orda", name: "Алтын Орда", fee: 1000, eta: "40–60 мин днём · 60–90 мин вечером и в выходные" },
  { id: "bulakty", name: "Булакты", fee: 1000, eta: "40–60 мин днём · 60–90 мин вечером и в выходные" },
  { id: "other", name: "Другой район", fee: 0, eta: "40–60 мин днём · 60–90 мин вечером и в выходные · цену уточнит оператор" },
];

let checkoutState = {
  name: "",
  phone: "",
  deliveryType: "delivery",
  deliveryZone: "asyl_arman",
  giftChoice: "compote",
  payMethod: "kaspi",
  cashChange: "",
  address: "",
  entrance: "",
  floor: "",
  apt: "",
  intercom: "",
  cutlery: 2,
  selectedDayOffset: null,
  selectedSlotId: null,
  comment: "",
};

function getSelectedZone() {
  return DELIVERY_ZONES.find((z) => z.id === checkoutState.deliveryZone) || DELIVERY_ZONES[0];
}

function getDeliveryFee() {
  if (checkoutState.deliveryType === "pickup") return 0;
  return Number(getSelectedZone().fee) || 0;
}

function getDeliverySummaryText() {
  if (checkoutState.deliveryType === "pickup") return "Самовывоз";
  const z = getSelectedZone();
  if (z.id === "other") return "Доставку уточнит оператор";
  return z.fee > 0 ? `${z.name} · доставка ${fmt(z.fee)}` : `${z.name} · доставка бесплатно`;
}
try {
  const rawCo = localStorage.getItem(STORAGE_KEYS.checkout);
  const savedCo = rawCo ? JSON.parse(rawCo) : null;
  if (savedCo && typeof savedCo === "object") {
    checkoutState = { ...checkoutState, ...savedCo };
  }
} catch {}
checkoutState.cutlery = Math.max(0, Math.min(20, Number.isFinite(Number(checkoutState.cutlery)) ? Number(checkoutState.cutlery) : 2));

function saveCheckoutState() {
  try {
    localStorage.setItem(STORAGE_KEYS.checkout, JSON.stringify(checkoutState));
  } catch {}
}

function normalizeKzDigits(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("8")) digits = "7" + digits.slice(1);
  else if (!digits.startsWith("7")) digits = "7" + digits;
  return digits.slice(0, 11);
}

function formatKzPhone(raw) {
  const d = normalizeKzDigits(raw);
  if (!d) return "";
  const body = d.slice(1);
  let out = "+7";
  if (body.length > 0) out += " (" + body.slice(0, 3);
  if (body.length >= 3) out += ")";
  if (body.length > 3) out += " " + body.slice(3, 6);
  if (body.length > 6) out += "-" + body.slice(6, 8);
  if (body.length > 8) out += "-" + body.slice(8, 10);
  return out;
}

function isValidKzPhone(raw) {
  const d = normalizeKzDigits(raw);
  return d.length === 11 && d.startsWith("7");
}

function formatStructuredAddress() {
  if (checkoutState.deliveryType === "pickup") return "Самовывоз";
  const parts = [checkoutState.address.trim()];
  if (checkoutState.entrance.trim()) parts.push(`под. ${checkoutState.entrance.trim()}`);
  if (checkoutState.floor.trim()) parts.push(`эт. ${checkoutState.floor.trim()}`);
  if (checkoutState.apt.trim()) parts.push(`кв. ${checkoutState.apt.trim()}`);
  if (checkoutState.intercom.trim()) parts.push(`дом. ${checkoutState.intercom.trim()}`);
  return parts.filter(Boolean).join(", ");
}

function formatCashChangeLabel(val) {
  const n = Number(String(val || "").replace(/\D/g, ""));
  if (!n) return "Без сдачи";
  return `Сдача с ${n.toLocaleString("ru-RU")} ₸`;
}

function cutleryLabel(n) {
  return n <= 0 ? "Без приборов" : `${n} перс.`;
}

function saveLocalFallbackOrder(payload) {
  let list = [];
  try {
    const raw = localStorage.getItem("noricrm_orders");
    list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) list = [];
  } catch { list = []; }
  const maxId = list.reduce((m, o) => Math.max(m, Number(o?.id) || 0), 999);
  const saved = {
    id: maxId + 1,
    ...payload,
    created_at: new Date().toISOString(),
  };
  list.unshift(saved);
  try { localStorage.setItem("noricrm_orders", JSON.stringify(list)); } catch {}
  try {
    if ("BroadcastChannel" in window) {
      const ch = new BroadcastChannel("sushicity_orders");
      ch.postMessage({ type: "NEW_ORDER", order: saved });
      ch.close();
    }
  } catch {}
  return saved;
}

function normalizeDoc(doc) {
  if (!doc || !Array.isArray(doc.categories)) return doc;
  const nextConfig = { ...(doc.config || {}) };
  const nextCategories = doc.categories
    .filter(Boolean)
    .map((c) => {
      const catImg = resolveImg(c.img);
      const copy = { ...c, img: catImg };
      if (Array.isArray(c.items)) {
        copy.items = c.items.filter(Boolean).map((it) => ({
          ...it,
          img: resolveImg(it.img || catImg),
        }));
      } else {
        copy.items = [];
      }
      return copy;
    });
  return { ...doc, config: nextConfig, categories: nextCategories };
}

function docDigest(doc) {
  return JSON.stringify({
    version: Number(doc?.version) || 0,
    config: doc?.config || {},
    categories: doc?.categories || [],
  });
}

function getInitialDoc() {
  try {
    const cached = JSON.parse(localStorage.getItem(STORAGE_KEYS.doc));
    if (cached && Array.isArray(cached.categories) && (Number(cached.version) || 0) >= (Number(SEED_DOC.version) || 0)) {
      return normalizeDoc(cached);
    }
  } catch {}
  return normalizeDoc(SEED_DOC);
}

function applyDoc(rawDoc) {
  const doc = normalizeDoc(rawDoc);
  if (!doc || !Array.isArray(doc.categories)) return;
  currentDocDigest = docDigest(doc);
  CONFIG = { ...CONFIG, ...(doc.config || {}) };
  MENU = doc.categories
    .filter((c) => !c.hidden)
    .map((c) => ({ ...c, items: (c.items || []).filter((it) => !it.hidden) }))
    .filter((c) => c.items.length);
  boot();
}

// 1. Мгновенный рендер меню
applyDoc(getInitialDoc());

// 2. Инициализация CRM Supabase (если включено в order.html) и синхронизация удалённого меню
if (window.SUSHI_CITY_ENABLE_CRM && window.supabase) {
  supabaseInitPromise = fetch("/api/config")
    .then((r) => (r.ok ? r.json() : null))
    .then((cfg) => {
      if (cfg && cfg.supabaseUrl && cfg.supabaseKey) {
        supabaseClient = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey);
      }
      return supabaseClient;
    })
    .catch(() => null);
}

const remoteMenuUrl = window.SUSHI_CITY_MENU_API || "";
if (remoteMenuUrl) {
  fetch(remoteMenuUrl)
    .then((r) => (r.ok ? r.json() : null))
    .then((remoteDoc) => {
      if (remoteDoc && Array.isArray(remoteDoc.categories)) {
        const normalized = normalizeDoc(remoteDoc);
        try { localStorage.setItem(STORAGE_KEYS.doc, JSON.stringify(normalized)); } catch {}
        if (docDigest(normalized) !== currentDocDigest) {
          applyDoc(normalized);
        }
      }
    })
    .catch(() => {});
}

function boot() {

const $ = (s, el = document) => el.querySelector(s);
const fmt = (n) => Number(n || 0).toLocaleString("ru-RU") + " ₸";
const plural = (n, [one, few, many]) => {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// Индекс всех товаров и вариантов
ITEMS = {};
MENU.forEach((cat) => {
  cat.img = resolveImg(cat.img);
  cat.items.forEach((it, i) => {
    it.id = it.uid || `${cat.id}-${i}`;
    it.catId = cat.id;
    it.img = resolveImg(it.img || cat.img);
    ITEMS[it.id] = it;
    if (it.variants) {
      it.variants.forEach((v, vIdx) => {
        const vKey = `${it.id}@${vIdx}`;
        ITEMS[vKey] = {
          ...it,
          id: vKey,
          baseId: it.id,
          variantIdx: vIdx,
          variantName: v.name,
          displayName: `${it.name} (${v.name})`,
          price: v.price,
          weight: v.weight || v.name,
        };
      });
    }
  });
});

const waLink = (text) => `https://wa.me/${CONFIG.whatsapp}${text ? "?text=" + encodeURIComponent(text) : ""}`;
const imgStyle = (it) => `object-position:${it.pos || "center"};scale:${it.zoom || 1};transform-origin:${it.pos || "center"}`;

if (!cartLoaded) {
  cartLoaded = true;
  try {
    const rawCart = localStorage.getItem(STORAGE_KEYS.cart);
    cart = (rawCart ? JSON.parse(rawCart) : {}) || {};
  } catch {
    cart = {};
  }
}
Object.keys(cart).forEach((id) => { if (!ITEMS[id]) delete cart[id]; });

document.querySelectorAll(".js-wa").forEach((a) => (a.href = waLink("Здравствуйте! Хочу сделать заказ в SUSHI CITY.")));
document.querySelectorAll(".js-ig").forEach((a) => (a.href = CONFIG.instagram));

/* ---------- Сетка категорий ---------- */
$("#catGrid").innerHTML = MENU.map((c, i) => {
  const isSets = c.id === "sets" || i === 0;
  const isDesktopWide = !isSets && i === MENU.length - 1 && (MENU.length - 1) % 3 === 1;
  return `
  <a class="cat reveal${isSets ? " cat--wide cat--featured" : ""}${isDesktopWide ? " cat--desktop-wide" : ""}" href="#${c.id}" style="--d:${(i % 2) * 0.06}s">
    <div class="cat__img"><img src="${c.img}" alt="" loading="lazy" decoding="async" /></div>
    <div class="cat__body">
      ${isSets ? `<span class="cat__pill">Выгоднее вместе</span>` : ""}
      <h3 class="cat__title">${esc(c.title)}</h3>
      <span class="cat__count">${c.items.length} ${plural(c.items.length, ["позиция", "позиции", "позиций"])}</span>
      ${(isSets || isDesktopWide) && c.sub ? `<p class="cat__sub">${esc(c.sub)}</p>` : ""}
    </div>
  </a>`;
}).join("");

$("#chips").innerHTML = MENU.map(
  (c) => `<a class="chip" href="#${c.id}" data-id="${c.id}"><img src="${c.img}" alt="" loading="lazy" decoding="async" />${esc(c.title)}</a>`
).join("");

renderMenuSections();

function renderMenuSections() {
  const q = searchQuery.trim().toLowerCase();
  let matchedCategories = 0;

  const html = MENU.map((c) => {
    const filteredItems = q
      ? c.items.filter((it) => {
          const hay = [
            it.name,
            it.desc || "",
            ...(it.lines || []),
            ...(it.variants ? it.variants.map((v) => v.name) : []),
          ]
            .join(" ")
            .toLowerCase();
          return hay.includes(q);
        })
      : c.items;

    if (!filteredItems.length) return "";
    matchedCategories++;
    const isFeatured = c.id === "sets";

    return `
    <section class="section${isFeatured ? " section--featured" : ""}" id="${c.id}">
      <header class="section__head">
        <img src="${c.img}" alt="" loading="lazy" decoding="async" />
        <div>
          <h2 class="section__title">${esc(c.title)}</h2>
          <p class="section__sub">${esc(c.sub || "")}</p>
        </div>
        <span class="section__count">${filteredItems.length}</span>
      </header>
      ${c.note && !q ? `<div class="info-notice section__note"><span class="info-notice__badge" aria-hidden="true">i</span><span>${esc(c.note)}</span></div>` : ""}
      <div class="grid">
        ${filteredItems.map((it) => cardHTML(it)).join("")}
      </div>
    </section>`;
  }).join("");

  $("#menu").innerHTML = matchedCategories
    ? html
    : `<section class="section"><p class="menu-search__empty">По запросу «${esc(searchQuery)}» ничего не найдено</p></section>`;

  observeSections();
}

function cardHTML(it) {
  if (it.variants) {
    const minPrice = Math.min(...it.variants.map((v) => v.price));
    const weights = it.variants.map((v) => v.name).join(" · ");
    return `
    <article class="card" data-id="${it.id}">
      <button class="card__media" type="button" data-open="${it.id}" aria-label="Подробнее: ${esc(it.name)}">
        <img src="${it.img}" alt="${esc(it.name)}" loading="lazy" decoding="async" style="${imgStyle(it)}" />
        ${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ""}
      </button>
      <div class="card__body">
        <div class="card__price">от ${fmt(minPrice)}</div>
        <h3 class="card__name">${esc(it.name)}</h3>
        <p class="card__weight">${esc(weights)}</p>
      </div>
      <div class="card__action" data-action="${it.id}">${actionHTML(it.id)}</div>
    </article>`;
  }

  return `
  <article class="card" data-id="${it.id}">
    <button class="card__media" type="button" data-open="${it.id}" aria-label="Подробнее: ${esc(it.name)}">
      <img src="${it.img}" alt="${esc(it.name)}" loading="lazy" decoding="async" style="${imgStyle(it)}" />
      ${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ""}
    </button>
    <div class="card__body">
      <div class="card__price">${fmt(it.price)}</div>
      <h3 class="card__name">${esc(it.name)}</h3>
      <p class="card__weight">${esc(it.weight || "1 шт")}</p>
      ${it.lines
        ? `<ul class="card__set-list">${it.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`
        : it.desc ? `<p class="card__desc-short">${esc(it.desc)}</p>` : ""}
    </div>
    <div class="card__action" data-action="${it.id}">${actionHTML(it.id)}</div>
  </article>`;
}

function actionHTML(id) {
  const it = ITEMS[id];
  if (!it) return "";

  if (it.variants) {
    const totalQ = Object.entries(cart).reduce((sum, [k, q]) => {
      return ITEMS[k]?.baseId === it.id ? sum + q : sum;
    }, 0);
    return `
      <button class="add add--variant${totalQ > 0 ? " is-in-cart" : ""}" type="button" data-open="${it.id}" aria-label="Выбрать ${esc(it.name)}">
        <span class="add__plus">+</span>
        ${totalQ > 0 ? `<span class="add__badge">${totalQ}</span>` : ""}
      </button>`;
  }

  const q = cart[id] || 0;
  if (!q) return `<button class="add" type="button" data-add="${id}" aria-label="Добавить">+</button>`;
  return `<div class="stepper">
    <button type="button" data-dec="${id}" aria-label="Убрать одну">−</button>
    <output>${q}</output>
    <button type="button" data-add="${id}" aria-label="Добавить ещё">+</button>
  </div>`;
}

/* ---------- Расписание и слоты ---------- */
const Schedule = window.StoreSchedule;

function cartHasSets() {
  return Object.entries(cart).some(([id, q]) => q > 0 && ITEMS[id]?.catId === "sets");
}

function resolveScheduleSelection() {
  const hasSets = cartHasSets();
  const status = Schedule ? Schedule.getStoreStatus() : "OPEN";
  const groups = Schedule ? Schedule.getScheduleGroups(hasSets) : [];
  if (!groups.length) {
    return { status, groups: [], activeGroup: null, activeSlot: null };
  }

  let activeGroup = groups.find((g) => g.dayOffset === checkoutState.selectedDayOffset);
  if (!activeGroup || !activeGroup.slots.length) {
    activeGroup = groups[0];
    checkoutState.selectedDayOffset = activeGroup.dayOffset;
  }

  let activeSlot = activeGroup.slots.find((s) => s.id === checkoutState.selectedSlotId);
  if (!activeSlot) {
    activeSlot = activeGroup.slots[0] || null;
    checkoutState.selectedSlotId = activeSlot ? activeSlot.id : null;
  }

  return { status, groups, activeGroup, activeSlot };
}

function nightOrderBannerMarkup() {
  const status = Schedule ? Schedule.getStoreStatus() : "OPEN";
  if (status !== "CLOSED") return "";
  const openTime = Schedule ? Schedule.formatHourLabel(Schedule.OPEN_HOUR) : "11:00";
  return `
    <div class="night-order-banner" role="status">
      <span>Сейчас кухня не работает (график 11:00–00:00). Вы можете оформить предварительный заказ — мы подтвердим его после открытия в ${openTime}.</span>
    </div>
  `;
}

function renderSlotPickerMarkup() {
  const { groups, activeGroup, activeSlot } = resolveScheduleSelection();
  if (!activeGroup || !activeSlot) return "";

  const activeIdx = activeGroup.slots.findIndex((s) => s.id === activeSlot.id);
  const INITIAL_VISIBLE = 5;
  const canToggleMore = activeGroup.slots.length > INITIAL_VISIBLE;
  const showAll = !canToggleMore || slotsExpanded;
  const visibleSlots = showAll
    ? activeGroup.slots
    : activeIdx >= INITIAL_VISIBLE
      ? [...activeGroup.slots.slice(0, INITIAL_VISIBLE - 1), activeSlot]
      : activeGroup.slots.slice(0, INITIAL_VISIBLE);
  const hiddenCount = activeGroup.slots.length - INITIAL_VISIBLE;

  return `
    <div class="slot-day-tabs" role="tablist" aria-label="День получения">
      ${groups.map((g) => `
        <button
          type="button"
          class="slot-day-tab${g.dayOffset === activeGroup.dayOffset ? " is-active" : ""}"
          data-slot-day="${g.dayOffset}"
        >
          ${esc(g.dayLabel)}
          <span class="slot-day-tab__date">${esc(g.dateLabel)}</span>
        </button>
      `).join("")}
    </div>
    <div class="slot-grid" role="group" aria-label="Время доставки или самовывоза">
      ${visibleSlots.map((s) => `
        <button
          type="button"
          class="slot-btn${s.id === "asap" ? " slot-btn--full" : ""}${s.id === activeSlot.id ? " is-active" : ""}"
          data-slot-id="${esc(s.id)}"
        >${esc(s.range)}</button>
      `).join("")}
    </div>
    ${canToggleMore ? `
      <button type="button" class="slot-more-btn" data-slot-more>
        ${showAll ? "Свернуть интервалы" : `Выбрать другое время (ещё ${hiddenCount})`}
      </button>
    ` : ""}
  `;
}

function updateStoreStatusUI() {
  if (!Schedule) return;
  const isClosed = Schedule.getStoreStatus() === "CLOSED";
  const statusText = Schedule.getHeaderStatusText();

  const heroStatus = $("#heroStoreStatus");
  const heroStatusText = $("#heroStoreStatusText");
  if (heroStatus) heroStatus.classList.toggle("is-closed", isClosed);
  if (heroStatusText) heroStatusText.textContent = statusText;

  const topStatus = $("#topbarStatus");
  if (topStatus) {
    topStatus.classList.toggle("is-closed", isClosed);
    topStatus.textContent = statusText;
  }

  if (sheet.open && sheet.dataset.mode === "cart" && Object.keys(cart).length) {
    const nightWrap = sheet.querySelector("#cartNightBannerWrap");
    if (nightWrap) nightWrap.innerHTML = nightOrderBannerMarkup();
  }
}

/* ---------- Корзина ---------- */
function cartItemsMarkup() {
  return Object.entries(cart).map(([id, q]) => {
    const it = ITEMS[id];
    if (!it) return "";
    const dispName = it.displayName || it.name;
    return `<li class="cart-item">
      <img src="${it.img}" alt="" style="${imgStyle(it)}" />
      <div class="cart-item__info">
        <div class="cart-item__name">${esc(dispName)}</div>
        <div class="cart-item__price">${esc(it.weight || "1 шт")} · ${fmt(it.price * q)}</div>
      </div>
      <div class="stepper">
        <button type="button" data-dec="${id}" aria-label="Убрать одну">−</button>
        <output>${q}</output>
        <button type="button" data-add="${id}" aria-label="Добавить ещё">+</button>
      </div>
    </li>`;
  }).join("");
}

function setQty(id, q) {
  if (q <= 0) delete cart[id];
  else cart[id] = q;
  try { localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart)); } catch {}
  const baseId = ITEMS[id]?.baseId || id;
  document.querySelectorAll(`[data-action="${baseId}"]`).forEach((el) => (el.innerHTML = actionHTML(baseId)));
  updateCartBar(true);
  if (sheet.open && sheet.dataset.mode === "cart") {
    if (!Object.keys(cart).length) {
      sheet.close();
    } else {
      const listEl = sheet.querySelector("#cartItemsList");
      const totalEl = sheet.querySelector("#cartTotalValue");
      const slotWrap = sheet.querySelector("#cartSlotPickerWrap");
      const nightWrap = sheet.querySelector("#cartNightBannerWrap");
      const { sum } = totals();
      if (listEl) listEl.innerHTML = cartItemsMarkup();
      if (totalEl) totalEl.textContent = fmt(sum);
      if (slotWrap) slotWrap.innerHTML = renderSlotPickerMarkup();
      if (nightWrap) nightWrap.innerHTML = nightOrderBannerMarkup();
    }
  }
  if (sheet.open && sheet.dataset.mode === baseId && !ITEMS[baseId]?.variants) {
    const act = sheet.querySelector(`[data-action="${baseId}"]`);
    if (act) act.innerHTML = actionHTML(baseId);
  }
}

function totals() {
  let count = 0, sum = 0;
  for (const [id, q] of Object.entries(cart)) {
    if (!ITEMS[id]) continue;
    count += q;
    sum += ITEMS[id].price * q;
  }
  return { count, sum };
}

function updateCartBar(bump) {
  const { count, sum } = totals();
  const bar = $("#cartbar");
  bar.hidden = count === 0;
  $("#cartCount").textContent = count;
  $("#cartSum").textContent = fmt(sum);
  if (bump) {
    const c = $("#cartCount");
    c.classList.remove("bump");
    void c.offsetWidth;
    c.classList.add("bump");
  }
}

function orderText() {
  const lines = Object.entries(cart).map(([id, q]) => {
    const it = ITEMS[id];
    if (!it) return "";
    if (it.variantName) {
      return `- ${it.name} (${it.variantName}) x ${q} = ${fmt(it.price * q)}`;
    }
    return `- ${it.name} (${it.weight || "1 шт"}) x ${q} = ${fmt(it.price * q)}`;
  }).filter(Boolean);

  const { sum } = totals();
  const name = checkoutState.name.trim() || "—";
  const phone = checkoutState.phone.trim() || "—";
  const isDelivery = checkoutState.deliveryType !== "pickup";
  const addressStr = formatStructuredAddress();
  const fulfillment = isDelivery ? `Доставка: ${addressStr}` : "Самовывоз";
  const payLabel = checkoutState.payMethod === "cash"
    ? `Наличные · ${formatCashChangeLabel(checkoutState.cashChange)}`
    : "Kaspi";
  const readiness = "Как можно скорее";
  const comment = checkoutState.comment.trim() || "—";

  return [
    "*Новый заказ — SUSHI CITY*",
    "──────────────────",
    ...lines,
    "──────────────────",
    `*Итого:* ${fmt(sum)}`,
    "",
    `*Имя:* ${name}`,
    `*Телефон:* ${phone}`,
    `*Получение:* ${fulfillment}`,
    `*Оплата:* ${payLabel}`,
    `*Приборы:* ${cutleryLabel(checkoutState.cutlery)}`,
    `*Время:* ${readiness}`,
    `*Комментарий:* ${comment}`,
  ].join("\n");
}

/* ---------- Шторка (<dialog>) ---------- */
const sheet = $("#sheet");
const sheetBody = $("#sheetBody");

function openSheet(mode) {
  sheet.dataset.mode = mode;
  sheet.scrollTop = 0;
  if (!sheet.open) sheet.showModal();
}

function currentModalUnitPrice() {
  const it = ITEMS[modalState.itemId];
  if (!it || !it.variants) return 0;
  const v = it.variants[modalState.variantIdx];
  return v ? v.price : 0;
}

function renderItem(id) {
  const it = ITEMS[id];
  if (!it) return;

  if (it.variants) {
    modalState = { itemId: id, variantIdx: 0, qty: 1 };
    const activeV = it.variants[0];
    const pickerTitle = it.pickerTitle || "Выберите вариант:";

    sheetBody.innerHTML = `
      <div class="sheet__img"><img src="${it.img}" alt="${esc(it.name)}" style="${imgStyle(it)}" /></div>
      <h2 class="sheet__title" id="sheetTitle">${esc(it.name)}</h2>
      ${it.lines ? `<ul class="sheet__set-list">${it.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}
      ${it.desc ? `<p class="sheet__desc">${esc(it.desc)}</p>` : ""}

      <div class="variant-picker">
        <div class="variant-picker__title">${esc(pickerTitle)}</div>
        <div class="variant-options">
          ${it.variants.map((v, idx) => {
            const isAct = idx === 0;
            const inCart = cart[`${id}@${idx}`] || 0;
            const sub = v.weight && v.weight !== v.name ? v.weight : "";
            const subText = [sub, inCart ? `в заказе: ${inCart}` : ""].filter(Boolean).join(" · ");
            return `
              <button type="button" class="variant-option${isAct ? " is-active" : ""}" data-modal-vidx="${idx}">
                <div class="variant-option__left">
                  <span class="variant-option__radio" aria-hidden="true">
                    <span class="variant-option__dot"></span>
                  </span>
                  <div class="variant-option__text">
                    <div class="variant-option__name">${esc(v.name)}</div>
                    ${subText ? `<div class="variant-option__weight">${esc(subText)}</div>` : ""}
                  </div>
                </div>
                <div class="variant-option__price">${fmt(v.price)}</div>
              </button>
            `;
          }).join("")}
        </div>
      </div>

      <div class="modal-qty-row">
        <span class="modal-qty-label">Количество</span>
        <div class="stepper">
          <button type="button" data-modal-dec aria-label="Меньше">−</button>
          <output id="modalQty">${modalState.qty}</output>
          <button type="button" data-modal-inc aria-label="Больше">+</button>
        </div>
      </div>

      <button type="button" class="modal-add-btn" id="modalAddBtn" data-modal-add="${id}">
        <span>Добавить в заказ</span>
        <span>·</span>
        <span id="modalAddPrice">${fmt(activeV.price * modalState.qty)}</span>
      </button>
    `;
    return;
  }

  sheetBody.innerHTML = `
    <div class="sheet__img"><img src="${it.img}" alt="${esc(it.name)}" style="${imgStyle(it)}" /></div>
    <h2 class="sheet__title" id="sheetTitle">${esc(it.name)}</h2>
    <div class="sheet__meta">
      <span class="sheet__price">${fmt(it.price)}</span>
      <span class="card__weight">${esc(it.weight || "1 шт")}</span>
    </div>
    ${it.lines ? `<ul class="sheet__set-list">${it.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}
    ${it.desc ? `<p class="sheet__desc">${esc(it.desc)}</p>` : ""}
    <div class="sheet__row">
      <div class="card__action" data-action="${id}" style="padding:0;align-items:center">${actionHTML(id)}</div>
      <a class="btn btn--wa" href="${waLink(`Здравствуйте! Хочу заказать: ${it.name} (${it.weight || "1 шт"}) — ${fmt(it.price)}`)}" target="_blank" rel="noopener"><span class="ico ico--wa"></span>Заказать в WhatsApp</a>
    </div>`;
}

function renderCart() {
  slotsExpanded = false;
  const entries = Object.entries(cart).filter(([id]) => ITEMS[id]);
  if (!entries.length) { sheet.close(); return; }
  const { sum } = totals();
  const isDelivery = checkoutState.deliveryType !== "pickup";
  const isKaspi = checkoutState.payMethod !== "cash";
  const cashPresets = ["", "5000", "10000", "20000"];
  const curCash = String(checkoutState.cashChange || "").replace(/\D/g, "");
  const isCustomCash = curCash && !cashPresets.includes(curCash);

  sheetBody.innerHTML = `
    <h2 class="sheet__title" id="sheetTitle">Ваш заказ</h2>
    <div id="cartNightBannerWrap">${nightOrderBannerMarkup()}</div>
    <ul class="cart-list" id="cartItemsList">
      ${cartItemsMarkup()}
    </ul>

    <form class="checkout-box" id="checkoutForm" novalidate>
      <h3 class="checkout-box__title">Оформление заказа</h3>
      <div class="checkout-grid">
        <div class="checkout-field">
          <label class="checkout-label" for="coName">Ваше имя <span class="checkout-label__req">*</span></label>
          <input
            class="checkout-input"
            id="coName"
            name="name"
            data-co-field="name"
            type="text"
            autocomplete="name"
            required
            aria-invalid="false"
            data-error="coNameErr"
            placeholder="Введите имя"
            value="${esc(checkoutState.name)}"
          />
          <div class="checkout-field-err" id="coNameErr">Укажите ваше имя</div>
        </div>

        <div class="checkout-field">
          <label class="checkout-label" for="coPhone">Телефон (WhatsApp) <span class="checkout-label__req">*</span></label>
          <input
            class="checkout-input"
            id="coPhone"
            name="tel"
            data-co-field="phone"
            type="tel"
            inputmode="tel"
            autocomplete="tel"
            required
            aria-invalid="false"
            data-error="coPhoneErr"
            placeholder="+7 (707) 000-00-00"
            value="${esc(formatKzPhone(checkoutState.phone) || checkoutState.phone)}"
          />
          <div class="checkout-field-err" id="coPhoneErr">Введите номер в формате +7 (7XX) XXX-XX-XX</div>
        </div>

        <div class="checkout-field">
          <span class="checkout-label">Способ получения</span>
          <div class="delivery-switch" role="group" aria-label="Способ получения">
            <button
              type="button"
              class="delivery-switch__btn${isDelivery ? " is-active" : ""}"
              data-delivery-type="delivery"
            >Доставка</button>
            <button
              type="button"
              class="delivery-switch__btn${!isDelivery ? " is-active" : ""}"
              data-delivery-type="pickup"
            >Самовывоз</button>
          </div>
          <div class="delivery-note" id="deliveryNoteText">${
            isDelivery
              ? esc(getSelectedZone().eta)
              : "Самовывоз — ЖК Асыл Арман, д. 9"
          }</div>
        </div>

        <div class="checkout-field" id="coAddressWrap"${isDelivery ? "" : " hidden"}>
          <label class="checkout-label" for="coZone">Район доставки</label>
          <select class="checkout-input checkout-select" id="coZone" style="margin-bottom:10px">
            ${DELIVERY_ZONES.map((z) => {
              const priceTxt = z.id === "other" ? "уточнит оператор" : (z.fee > 0 ? fmt(z.fee) : "Бесплатно");
              return `<option value="${esc(z.id)}"${z.id === getSelectedZone().id ? " selected" : ""}>${esc(z.name)} — ${priceTxt}</option>`;
            }).join("")}
          </select>
          <label class="checkout-label" for="coAddress">Улица и дом <span class="checkout-label__req">*</span></label>
          <input
            class="checkout-input"
            id="coAddress"
            name="address-line1"
            data-co-field="address"
            type="text"
            autocomplete="address-line1"
            ${isDelivery ? "required" : ""}
            aria-invalid="false"
            data-error="coAddressErr"
            placeholder="Улица, номер дома"
            value="${esc(checkoutState.address)}"
          />
          <div class="checkout-field-err" id="coAddressErr">Укажите улицу и номер дома</div>

          <div class="checkout-addr-subgrid">
            <input
              class="checkout-input checkout-input--sm"
              id="coEntrance"
              data-co-field="entrance"
              type="text"
              inputmode="text"
              placeholder="Подъезд"
              aria-label="Подъезд"
              value="${esc(checkoutState.entrance)}"
            />
            <input
              class="checkout-input checkout-input--sm"
              id="coFloor"
              data-co-field="floor"
              type="text"
              inputmode="text"
              placeholder="Этаж"
              aria-label="Этаж"
              value="${esc(checkoutState.floor)}"
            />
            <input
              class="checkout-input checkout-input--sm"
              id="coApt"
              name="address-line2"
              data-co-field="apt"
              type="text"
              autocomplete="address-line2"
              placeholder="Кв. / офис"
              aria-label="Квартира или офис"
              value="${esc(checkoutState.apt)}"
            />
            <input
              class="checkout-input checkout-input--sm"
              id="coIntercom"
              data-co-field="intercom"
              type="text"
              placeholder="Домофон"
              aria-label="Домофон"
              value="${esc(checkoutState.intercom)}"
            />
          </div>
        </div>

        <div class="checkout-field">
          <div class="cutlery-row">
            <div>
              <span class="checkout-label">Приборы</span>
              <span class="cutlery-sub">Палочки и салфетки</span>
            </div>
            <div class="stepper">
              <button type="button" data-cutlery-delta="-1" aria-label="Меньше приборов">−</button>
              <output id="coCutleryOut">${esc(cutleryLabel(checkoutState.cutlery))}</output>
              <button type="button" data-cutlery-delta="1" aria-label="Больше приборов">+</button>
            </div>
          </div>
        </div>

        <div class="checkout-field">
          <span class="checkout-label">Оплата</span>
          <div class="delivery-switch" role="group" aria-label="Способ оплаты">
            <button
              type="button"
              class="delivery-switch__btn${isKaspi ? " is-active" : ""}"
              data-pay-method="kaspi"
            >Kaspi</button>
            <button
              type="button"
              class="delivery-switch__btn${!isKaspi ? " is-active" : ""}"
              data-pay-method="cash"
            >Наличные</button>
          </div>
          <div class="kaspi-note" id="kaspiNoteWrap"${isKaspi ? "" : " hidden"}>
            <div class="kaspi-note__text">
              Ссылка на оплату Kaspi откроется после нажатия «Оформить заказ».
            </div>
          </div>
          <div class="cash-change-wrap" id="cashChangeWrap"${!isKaspi ? "" : " hidden"}>
            <span class="cash-change-wrap__label">Подготовить сдачу с:</span>
            <div class="cash-chips">
              <button type="button" class="cash-chip${curCash === "" ? " is-active" : ""}" data-cash-change="">Без сдачи</button>
              <button type="button" class="cash-chip${curCash === "5000" ? " is-active" : ""}" data-cash-change="5000">5 000 ₸</button>
              <button type="button" class="cash-chip${curCash === "10000" ? " is-active" : ""}" data-cash-change="10000">10 000 ₸</button>
              <button type="button" class="cash-chip${curCash === "20000" ? " is-active" : ""}" data-cash-change="20000">20 000 ₸</button>
            </div>
            <input
              class="checkout-input checkout-input--sm"
              id="coCashCustom"
              type="text"
              inputmode="numeric"
              placeholder="Другая купюра, например 15000"
              aria-label="Сдача с другой суммы"
              value="${isCustomCash ? esc(curCash) : ""}"
            />
          </div>
        </div>

        <div class="checkout-field" id="coGiftField">
          <span class="checkout-label">Подарок от 3 000 ₸</span>
          ${sum >= GIFT_THRESHOLD
            ? `<div class="delivery-switch" role="group" aria-label="Выбор подарка">
                <button type="button" class="delivery-switch__btn${checkoutState.giftChoice !== "fries" ? " is-active" : ""}" data-gift-choice="compote">Компот</button>
                <button type="button" class="delivery-switch__btn${checkoutState.giftChoice === "fries" ? " is-active" : ""}" data-gift-choice="fries">Картофель фри</button>
              </div>`
            : `<div class="gift-hint">Ещё ${fmt(GIFT_THRESHOLD - sum)} до подарка — компот или фри</div>`
          }
        </div>

        <div class="checkout-field">
          <label class="checkout-label" for="coComment">Комментарий к заказу</label>
          <textarea
            class="checkout-textarea"
            id="coComment"
            data-co-field="comment"
            rows="2"
            placeholder="Ориентир для курьера, пожелания к заказу..."
          >${esc(checkoutState.comment)}</textarea>
        </div>
      </div>
    </form>

    <div class="cart-total">
      <div>
        <span>Итого</span>
        <span class="cart-total__sub" id="cartDeliverySub">${esc(getDeliverySummaryText())}</span>
      </div>
      <span id="cartTotalValue">${fmt(sum + getDeliveryFee())}</span>
    </div>

    <div class="checkout-error" id="checkoutError" hidden></div>

    <div class="info-notice info-notice--cart">
      <span class="info-notice__badge" aria-hidden="true">i</span>
      <span>После отправки заказ сразу поступает в кассу кухни, а чек Kaspi удобно продублировать в WhatsApp.</span>
    </div>

    <button type="submit" form="checkoutForm" class="btn btn--wa" id="checkoutSubmitBtn" style="width:100%">
      <span class="ico ico--wa"></span>Оформить заказ
    </button>
    <button class="link-btn" type="button" data-clear>Очистить корзину</button>`;
}

function linkFieldError(el, shown) {
  if (!el) return;
  const errId = el.dataset.error;
  if (!errId) return;
  const ids = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter((id) => id && id !== errId);
  if (shown) ids.push(errId);
  if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
  else el.removeAttribute("aria-describedby");
}

function setFieldInvalidState(el, invalid) {
  if (!el) return;
  el.classList.toggle("is-invalid", Boolean(invalid));
  el.setAttribute("aria-invalid", invalid ? "true" : "false");
  linkFieldError(el, Boolean(invalid));
}

function broadcastNewOrder(order) {
  try {
    if (order && "BroadcastChannel" in window) {
      const ch = new BroadcastChannel("sushicity_orders");
      ch.postMessage({ type: "NEW_ORDER", order });
      ch.close();
    }
  } catch {}
}

async function insertOrderToSupabase(payload) {
  let lastCode = "network_error";

  // 1. Primary path: same-origin server endpoint POST /api/create-order (with 1 retry)
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status !== 404) {
        const body = await res.json().catch(() => null);
        if (res.ok && body && body.ok && body.order) {
          broadcastNewOrder(body.order);
          return { order: body.order, code: null };
        }
        if (body && body.code) lastCode = body.code;
        else lastCode = `http_${res.status}`;
      } else {
        lastCode = "route_404";
        break;
      }
    } catch {
      lastCode = "network_error";
    }
    if (attempt === 0) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }

  // 2. Fallback: direct browser Supabase client if initialized
  await Promise.race([
    supabaseInitPromise,
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]);
  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient.from("orders").insert([payload]).select();
      if (!error && data && data[0]) {
        broadcastNewOrder(data[0]);
        return { order: data[0], code: null };
      }
      if (error) lastCode = error.code || "supabase_error";
    } catch {
      lastCode = "supabase_network";
    }
  } else if (lastCode === "route_404") {
    lastCode = "env_missing";
  }

  return { order: null, code: lastCode };
}

async function submitOrder(options = {}) {
  const kaspiPaidConfirmed = Boolean(options && options.kaspiPaidConfirmed);
  const errEl = sheet.querySelector("#checkoutError");
  const nameInput = sheet.querySelector("#coName");
  const phoneInput = sheet.querySelector("#coPhone");
  const addrInput = sheet.querySelector("#coAddress");
  const submitBtn = sheet.querySelector("#checkoutSubmitBtn") || sheet.querySelector("#btnConfirmKaspiPaid");

  [nameInput, phoneInput, addrInput].forEach((el) => setFieldInvalidState(el, false));
  if (errEl) errEl.hidden = true;

  const isDelivery = checkoutState.deliveryType !== "pickup";
  const missing = [];
  if (!checkoutState.name.trim()) missing.push({ el: nameInput, label: "имя" });
  if (!isValidKzPhone(checkoutState.phone)) missing.push({ el: phoneInput, label: "корректный номер +7" });
  if (isDelivery && !checkoutState.address.trim()) missing.push({ el: addrInput, label: "улицу и дом" });

  if (missing.length > 0) {
    missing.forEach(({ el }) => setFieldInvalidState(el, true));
    if (errEl) {
      errEl.textContent = `Пожалуйста, проверьте: ${missing.map((m) => m.label).join(", ")}`;
      errEl.hidden = false;
    }
    const firstEl = missing[0].el;
    if (firstEl) {
      firstEl.scrollIntoView({ behavior: "smooth", block: "center" });
      firstEl.focus({ preventScroll: true });
    }
    return;
  }

  const formattedPhone = formatKzPhone(checkoutState.phone);
  checkoutState.phone = formattedPhone;
  saveCheckoutState();

  const { sum } = totals();
  const deliveryFee = getDeliveryFee();
  const grandTotal = sum + deliveryFee;
  const selectedZone = getSelectedZone();
  const KASPI_PAY_URL = "https://pay.kaspi.kz/pay/qavoafwl";

  // Kaspi orders are NOT sent to cashier until client goes through Kaspi Pay step and confirms payment
  if (checkoutState.payMethod !== "cash" && !kaspiPaidConfirmed) {
    const addrPreview = isDelivery ? `${selectedZone.name}, ${formatStructuredAddress()}` : "Самовывоз";
    sheet.dataset.mode = "kaspi-pay";
    sheetBody.innerHTML = `
      <div class="success-box">
        <div class="success-box__mark" aria-hidden="true">₸</div>
        <h2 class="success-box__title" id="sheetTitle">Оплата Kaspi</h2>
        <p class="success-box__sub">
          Сумма: <strong>${fmt(grandTotal)}</strong><br>
          ${esc(addrPreview)}
        </p>
        <button type="button" class="btn btn--ghost" data-copy-sum="${Math.round(grandTotal)}" style="width:100%;margin-bottom:8px">
          Скопировать сумму
        </button>
        <a class="btn btn--primary" href="${KASPI_PAY_URL}" target="_blank" rel="noopener" data-kaspi-open style="width:100%;margin-bottom:10px">
          1. Оплатить в Kaspi
        </a>
        <button type="button" class="btn btn--wa" id="btnConfirmKaspiPaid" data-confirm-kaspi-paid disabled style="width:100%;margin-bottom:12px;opacity:0.55">
          2. Оплачено — отправить заказ
        </button>
        <button type="button" class="link-btn" data-back-to-cart>Назад</button>
      </div>
    `;
    return;
  }

  const waUrl = waLink(orderText());
  const orderItems = Object.entries(cart)
    .map(([id, q]) => {
      const it = ITEMS[id];
      if (!it || q <= 0) return null;
      return { id, name: it.displayName || it.name, quantity: q, price: it.price };
    })
    .filter(Boolean);

  if (sum >= GIFT_THRESHOLD) {
    const giftName = checkoutState.giftChoice === "fries" ? "Подарок: Картофель фри" : "Подарок: Компот";
    orderItems.push({ id: "site-gift", name: giftName, quantity: 1, price: 0 });
  }
  if (isDelivery && deliveryFee > 0) {
    orderItems.push({ id: "delivery-fee", name: `Доставка: ${selectedZone.name}`, quantity: 1, price: deliveryFee });
  }

  const timeLabel = "Как можно скорее";
  const isPreorder = false;
  const addrText = isDelivery ? `${selectedZone.name}, ${formatStructuredAddress()}` : "Самовывоз";
  const cashNum = checkoutState.payMethod === "cash"
    ? Number(String(checkoutState.cashChange || "").replace(/\D/g, "")) || 0
    : 0;

  const orderMeta = {
    __meta: true,
    deliveryType: isDelivery ? "delivery" : "pickup",
    addressParts: {
      street: checkoutState.address.trim(),
      entrance: checkoutState.entrance.trim(),
      floor: checkoutState.floor.trim(),
      apt: checkoutState.apt.trim(),
      intercom: checkoutState.intercom.trim(),
    },
    paymentMethod: checkoutState.payMethod === "cash" ? "cash" : "kaspi",
    cashChangeFrom: cashNum,
    paid: false,
    kaspiConfirmedByClient: kaspiPaidConfirmed,
    cutlery: checkoutState.cutlery,
    timeLabel,
    isPreorder,
    comment: checkoutState.comment.trim(),
    source: "site",
    cancelReason: "",
  };

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "Отправляем заказ...";
  }

  const payload = {
    name: checkoutState.name.trim(),
    phone: formattedPhone,
    address: addrText,
    items: [...orderItems, orderMeta],
    total: grandTotal,
    status: "new",
  };

  const crmEnabled = Boolean(window.SUSHI_CITY_ENABLE_CRM);
  const isLocalHost = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/i.test(window.location.hostname || "");
  let confirmedId = null;
  let savedLocally = false;

  if (crmEnabled) {
    const { order: inserted, code: errCode } = await insertOrderToSupabase(payload);
    if (inserted && inserted.id) {
      confirmedId = inserted.id;
    } else if (isLocalHost) {
      const fallbackSaved = saveLocalFallbackOrder(payload);
      confirmedId = fallbackSaved.id;
      savedLocally = true;
    } else {
      // Production: do NOT clear cart or pretend the kitchen received the order
      sheet.dataset.mode = "retry";
      sheetBody.innerHTML = `
        <div class="success-box">
          <div class="success-box__mark" aria-hidden="true">!</div>
          <h2 class="success-box__title" id="sheetTitle">Не удалось передать заказ в кассу</h2>
          <p class="success-box__sub">
            Возникла временная ошибка связи. Ваша корзина сохранена — отправьте заказ напрямую в WhatsApp или повторите попытку.
            ${errCode ? `<br><span style="opacity:0.75;font-size:0.86em;">Код ошибки: ${esc(errCode)}</span>` : ""}
          </p>
          <a class="btn btn--wa" href="${waUrl}" target="_blank" rel="noopener" style="width:100%;margin-bottom:10px">
            <span class="ico ico--wa"></span>Отправить заказ в WhatsApp
          </a>
          <button type="button" class="btn btn--primary" data-retry-order style="width:100%;margin-bottom:10px">Повторить отправку в кассу</button>
          <button type="button" class="link-btn" data-back-to-cart>Вернуться к заказу</button>
        </div>
      `;
      return;
    }
  }

  cart = {};
  try { localStorage.removeItem(STORAGE_KEYS.cart); } catch {}
  document.querySelectorAll("[data-action]").forEach((el) => (el.innerHTML = actionHTML(el.dataset.action)));
  updateCartBar();

  const isKaspiOrder = checkoutState.payMethod !== "cash";
  const paySummary = !isKaspiOrder
    ? `Наличные · ${formatCashChangeLabel(cashNum)}`
    : "Kaspi";

  const heading = !crmEnabled
    ? "Заказ сформирован"
    : savedLocally
      ? "Заказ сохранён"
      : "Заказ принят";

  sheet.dataset.mode = "success";
  sheetBody.innerHTML = `
    <div class="success-box">
      <div class="success-box__mark" aria-hidden="true">✓</div>
      <h2 class="success-box__title" id="sheetTitle">${esc(heading)}</h2>
      <p class="success-box__sub">
        ${confirmedId ? `Заказ <strong>#${esc(confirmedId)}</strong><br>` : ""}
        Сумма: <strong>${fmt(grandTotal)}</strong><br>
        ${esc(addrText)}<br>
        Оплата: ${esc(paySummary)}
      </p>
      <a class="btn btn--wa" href="${waUrl}" target="_blank" rel="noopener" style="width:100%;margin-bottom:10px">
        <span class="ico ico--wa"></span>Отправить чек в WhatsApp
      </a>
      <button type="button" class="link-btn" data-close>Вернуться в меню</button>
    </div>
  `;
}

/* ---------- События ---------- */
if (!listenersBound) {
listenersBound = true;

const searchInput = $("#menuSearch");
const searchClear = $("#menuSearchClear");
if (searchInput) {
  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    if (searchClear) searchClear.hidden = !searchQuery.trim();
    renderMenuSections();
  });
}
if (searchClear && searchInput) {
  searchClear.addEventListener("click", () => {
    searchQuery = "";
    searchInput.value = "";
    searchClear.hidden = true;
    renderMenuSections();
    searchInput.focus();
  });
}

document.addEventListener("change", (e) => {
  const zoneSel = e.target.closest("#coZone");
  if (!zoneSel) return;
  checkoutState.deliveryZone = zoneSel.value || "asyl_arman";
  saveCheckoutState();
  const noteText = sheet.querySelector("#deliveryNoteText");
  if (noteText) noteText.textContent = getSelectedZone().eta;
  const footSub = sheet.querySelector("#cartDeliverySub");
  if (footSub) footSub.textContent = getDeliverySummaryText();
  const totalEl = sheet.querySelector("#cartTotalValue");
  if (totalEl) totalEl.textContent = fmt(totals().sum + getDeliveryFee());
});

document.addEventListener("input", (e) => {
  const cashCustom = e.target.closest("#coCashCustom");
  if (cashCustom) {
    const clean = cashCustom.value.replace(/\D/g, "");
    cashCustom.value = clean;
    checkoutState.cashChange = clean;
    saveCheckoutState();
    sheet.querySelectorAll("[data-cash-change]").forEach((b) => b.classList.toggle("is-active", b.dataset.cashChange === clean));
    return;
  }

  const field = e.target.closest("[data-co-field]");
  if (!field) return;
  const key = field.dataset.coField;
  if (key === "phone") {
    const formatted = formatKzPhone(field.value);
    if (field.value !== formatted && formatted) field.value = formatted;
    checkoutState.phone = formatted || field.value;
    if (isValidKzPhone(checkoutState.phone)) setFieldInvalidState(field, false);
  } else {
    checkoutState[key] = field.value;
    if (field.value.trim()) setFieldInvalidState(field, false);
  }
  saveCheckoutState();
  const errEl = sheet.querySelector("#checkoutError");
  if (errEl) errEl.hidden = true;
});

document.addEventListener("blur", (e) => {
  const field = e.target.closest("#checkoutForm [data-co-field]");
  if (!field) return;
  const key = field.dataset.coField;
  if (key === "name") setFieldInvalidState(field, !field.value.trim());
  else if (key === "phone") setFieldInvalidState(field, Boolean(field.value.trim()) && !isValidKzPhone(field.value));
  else if (key === "address" && checkoutState.deliveryType !== "pickup") {
    setFieldInvalidState(field, !field.value.trim());
  }
}, true);

document.addEventListener("submit", (e) => {
  if (e.target && e.target.id === "checkoutForm") {
    e.preventDefault();
    submitOrder();
  }
});

document.addEventListener("click", (e) => {
  const cutleryBtn = e.target.closest("[data-cutlery-delta]");
  if (cutleryBtn) {
    const delta = Number(cutleryBtn.dataset.cutleryDelta) || 0;
    checkoutState.cutlery = Math.max(0, Math.min(20, (Number(checkoutState.cutlery) || 0) + delta));
    saveCheckoutState();
    const out = sheet.querySelector("#coCutleryOut");
    if (out) out.textContent = cutleryLabel(checkoutState.cutlery);
    return;
  }

  const copySumBtn = e.target.closest("[data-copy-sum]");
  if (copySumBtn) {
    const val = String(copySumBtn.dataset.copySum || "");
    if (val && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).catch(() => {});
    }
    const prev = copySumBtn.textContent;
    copySumBtn.textContent = "Сумма скопирована";
    setTimeout(() => { copySumBtn.textContent = prev; }, 1800);
    return;
  }

  const copyKaspiBtn = e.target.closest("[data-copy-kaspi]");
  if (copyKaspiBtn) {
    const kaspiCopy = `+${normalizeKzDigits(CONFIG.whatsapp) || "77076823050"}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(kaspiCopy).catch(() => {});
    }
    copyKaspiBtn.textContent = "Скопировано";
    setTimeout(() => { copyKaspiBtn.textContent = "Копировать"; }, 1800);
    return;
  }

  if (e.target.closest("[data-kaspi-open]")) {
    const confirmBtn = sheet.querySelector("#btnConfirmKaspiPaid");
    if (confirmBtn) {
      confirmBtn.disabled = false;
      confirmBtn.style.opacity = "1";
    }
    return;
  }

  if (e.target.closest("[data-confirm-kaspi-paid]")) {
    submitOrder({ kaspiPaidConfirmed: true });
    return;
  }

  if (e.target.closest("[data-retry-order]")) {
    submitOrder({ kaspiPaidConfirmed: checkoutState.payMethod !== "cash" });
    return;
  }

  if (e.target.closest("[data-back-to-cart]")) {
    renderCart();
    openSheet("cart");
    return;
  }

  const cashChip = e.target.closest("[data-cash-change]");
  if (cashChip) {
    const val = cashChip.dataset.cashChange || "";
    checkoutState.cashChange = val;
    saveCheckoutState();
    sheet.querySelectorAll("[data-cash-change]").forEach((b) => b.classList.toggle("is-active", b.dataset.cashChange === val));
    const customInput = sheet.querySelector("#coCashCustom");
    if (customInput) customInput.value = "";
    return;
  }

  const giftBtn = e.target.closest("[data-gift-choice]");
  if (giftBtn) {
    checkoutState.giftChoice = giftBtn.dataset.giftChoice === "fries" ? "fries" : "compote";
    saveCheckoutState();
    sheet.querySelectorAll("[data-gift-choice]").forEach((b) => b.classList.toggle("is-active", b.dataset.giftChoice === checkoutState.giftChoice));
    return;
  }

  const delivBtn = e.target.closest("[data-delivery-type]");
  if (delivBtn) {
    const type = delivBtn.dataset.deliveryType;
    checkoutState.deliveryType = type;
    saveCheckoutState();
    const isDeliv = type !== "pickup";
    sheet.querySelectorAll("[data-delivery-type]").forEach((b) => b.classList.toggle("is-active", b.dataset.deliveryType === type));
    const addrWrap = sheet.querySelector("#coAddressWrap");
    if (addrWrap) addrWrap.hidden = !isDeliv;
    const addrInput = sheet.querySelector("#coAddress");
    if (addrInput) {
      if (isDeliv) addrInput.setAttribute("required", "");
      else {
        addrInput.removeAttribute("required");
        setFieldInvalidState(addrInput, false);
      }
    }
    const noteText = sheet.querySelector("#deliveryNoteText");
    if (noteText) {
      noteText.textContent = isDeliv ? getSelectedZone().eta : "Самовывоз — ЖК Асыл Арман, д. 9";
    }
    const footSub = sheet.querySelector("#cartDeliverySub");
    if (footSub) footSub.textContent = getDeliverySummaryText();
    const totalEl = sheet.querySelector("#cartTotalValue");
    if (totalEl) totalEl.textContent = fmt(totals().sum + getDeliveryFee());
    return;
  }

  const payBtn = e.target.closest("[data-pay-method]");
  if (payBtn) {
    const m = payBtn.dataset.payMethod;
    checkoutState.payMethod = m;
    saveCheckoutState();
    sheet.querySelectorAll("[data-pay-method]").forEach((b) => b.classList.toggle("is-active", b.dataset.payMethod === m));
    const kaspiWrap = sheet.querySelector("#kaspiNoteWrap");
    if (kaspiWrap) kaspiWrap.hidden = m !== "kaspi";
    const cashWrap = sheet.querySelector("#cashChangeWrap");
    if (cashWrap) cashWrap.hidden = m !== "cash";
    return;
  }

  const dayTab = e.target.closest("[data-slot-day]");
  if (dayTab) {
    checkoutState.selectedDayOffset = Number(dayTab.dataset.slotDay);
    checkoutState.selectedSlotId = null;
    slotsExpanded = false;
    const slotWrap = sheet.querySelector("#cartSlotPickerWrap");
    if (slotWrap) slotWrap.innerHTML = renderSlotPickerMarkup();
    saveCheckoutState();
    return;
  }

  const slotBtn = e.target.closest("[data-slot-id]");
  if (slotBtn) {
    checkoutState.selectedSlotId = slotBtn.dataset.slotId;
    saveCheckoutState();
    sheet.querySelectorAll("[data-slot-id]").forEach((b) => b.classList.toggle("is-active", b.dataset.slotId === checkoutState.selectedSlotId));
    return;
  }

  if (e.target.closest("[data-slot-more]")) {
    slotsExpanded = !slotsExpanded;
    const slotWrap = sheet.querySelector("#cartSlotPickerWrap");
    if (slotWrap) slotWrap.innerHTML = renderSlotPickerMarkup();
    return;
  }

  const vOpt = e.target.closest("[data-modal-vidx]");
  if (vOpt) {
    const idx = Number(vOpt.dataset.modalVidx);
    modalState.variantIdx = idx;
    sheet.querySelectorAll("[data-modal-vidx]").forEach((opt) => opt.classList.toggle("is-active", Number(opt.dataset.modalVidx) === idx));
    const addPrice = sheet.querySelector("#modalAddPrice");
    if (addPrice) addPrice.textContent = fmt(currentModalUnitPrice() * modalState.qty);
    return;
  }

  if (e.target.closest("[data-modal-dec]")) {
    if (modalState.qty > 1) {
      modalState.qty--;
      const qtyOut = sheet.querySelector("#modalQty");
      if (qtyOut) qtyOut.textContent = modalState.qty;
      const addPrice = sheet.querySelector("#modalAddPrice");
      if (addPrice) addPrice.textContent = fmt(currentModalUnitPrice() * modalState.qty);
    }
    return;
  }

  if (e.target.closest("[data-modal-inc]")) {
    modalState.qty++;
    const qtyOut = sheet.querySelector("#modalQty");
    if (qtyOut) qtyOut.textContent = modalState.qty;
    const addPrice = sheet.querySelector("#modalAddPrice");
    if (addPrice) addPrice.textContent = fmt(currentModalUnitPrice() * modalState.qty);
    return;
  }

  const addBtn = e.target.closest("[data-modal-add]");
  if (addBtn) {
    const itemId = addBtn.dataset.modalAdd;
    const it = ITEMS[itemId];
    if (it && it.variants) {
      const targetKey = `${itemId}@${modalState.variantIdx}`;
      setQty(targetKey, (cart[targetKey] || 0) + modalState.qty);
      addBtn.classList.add("is-success");
      addBtn.innerHTML = `<span>Добавлено в заказ</span>`;
      setTimeout(() => sheet.close(), 280);
    }
    return;
  }

  const t = e.target.closest("[data-add],[data-dec],[data-open],[data-close],[data-clear]");
  if (!t) return;
  if (t.dataset.add) setQty(t.dataset.add, (cart[t.dataset.add] || 0) + 1);
  else if (t.dataset.dec) setQty(t.dataset.dec, (cart[t.dataset.dec] || 0) - 1);
  else if (t.dataset.open) { renderItem(t.dataset.open); openSheet(t.dataset.open); }
  else if ("close" in t.dataset) sheet.close();
  else if ("clear" in t.dataset) {
    cart = {};
    try { localStorage.removeItem(STORAGE_KEYS.cart); } catch {}
    document.querySelectorAll("[data-action]").forEach((el) => (el.innerHTML = actionHTML(el.dataset.action)));
    updateCartBar();
    sheet.close();
  }
});

$("#cartbar").addEventListener("click", () => { renderCart(); openSheet("cart"); });

// Fallback для браузеров без поддержки <dialog closedby="any">
if (!("closedBy" in HTMLDialogElement.prototype)) {
  const outside = (e) => {
    const r = sheet.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  sheet.addEventListener("pointerdown", (e) => { pressedOutside = outside(e); });
  sheet.addEventListener("pointerup", (e) => { if (pressedOutside && outside(e)) sheet.close(); });
}

// Свайп вниз для закрытия шторки
let startY = null;
sheet.addEventListener("touchstart", (e) => {
  if (e.target.closest("input, textarea, select, .slot-day-tabs, .slot-grid")) {
    startY = null;
    return;
  }
  startY = sheet.scrollTop <= 0 ? e.touches[0].clientY : null;
}, { passive: true });
sheet.addEventListener("touchend", (e) => {
  if (startY !== null && e.changedTouches[0].clientY - startY > 90 && sheet.scrollTop <= 0) sheet.close();
  startY = null;
});

} /* end listenersBound */

/* ---------- Анимации появления ---------- */
if (revealObs) revealObs.disconnect();
revealObs = new IntersectionObserver(
  (entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("is-in"); revealObs.unobserve(en.target); }
  }),
  { rootMargin: "0px 0px -8% 0px", threshold: 0.1 }
);
document.querySelectorAll(".reveal").forEach((el) => revealObs.observe(el));

/* ---------- Верхняя панель ---------- */
const topbar = $("#topbar");
if (heroObs) heroObs.disconnect();
heroObs = new IntersectionObserver(([en]) => topbar.classList.toggle("is-visible", !en.isIntersecting), {
  rootMargin: "-60% 0px 0px 0px",
});
heroObs.observe($(".hero"));

/* ---------- Активная категория в ленте ---------- */
const chips = $("#chips");
let activeId = null;
const setActive = (id) => {
  if (id === activeId) return;
  activeId = id;
  chips.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c.dataset.id === id));
  const chip = chips.querySelector(`[data-id="${id}"]`);
  if (chip) chips.scrollTo({ left: chip.offsetLeft - (chips.clientWidth - chip.offsetWidth) / 2, behavior: "smooth" });
};
function observeSections() {
  if (secObs) secObs.disconnect();
  secObs = new IntersectionObserver(
    (entries) => entries.forEach((en) => en.isIntersecting && setActive(en.target.id)),
    { rootMargin: "-35% 0px -60% 0px" }
  );
  document.querySelectorAll(".section").forEach((s) => secObs.observe(s));
}
observeSections();

updateCartBar();
updateStoreStatusUI();
if (!statusInterval) {
  statusInterval = setInterval(updateStoreStatusUI, 60000);
}

/* ---------- Тексты из настроек ---------- */
if (CONFIG.tagline) { const t = $(".hero__tagline"); if (t) t.textContent = CONFIG.tagline; }
const addrLabel = CONFIG.address || "Алматы · Доставка и самовывоз";
const heroAddr = $("#heroAddress");
if (heroAddr) heroAddr.textContent = `${addrLabel} · Халал`;
const footAddr = $("#footerAddress");
if (footAddr) footAddr.textContent = `${addrLabel} · Ежедневно 11:00–00:00`;
if (CONFIG.footerText) {
  const f = $(".footer__text");
  if (f) f.innerHTML = esc(CONFIG.footerText).replace(/\n/g, "<br />");
}
}
