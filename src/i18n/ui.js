// Подписи интерфейса на трёх языках. Ключи общие, тексты — по языкам.
import { pack } from './packs.js';

const ui = {
  ru: {
    skip: 'Перейти к содержимому',
    'nav.services': 'Услуги', 'nav.pricing': 'Цены', 'nav.reviews': 'Отзывы', 'nav.faq': 'FAQ', 'nav.contact': 'Контакты',
    'nav.aria': 'Основная навигация', 'brand.aria': 'PRIME IT — главная', 'brand.small': 'Выездной сервис · Алматы',
    'header.whatsappAria': 'Написать в WhatsApp', 'menu.open': 'Открыть меню', 'menu.close': 'Закрыть меню',
    'lang.aria': 'Язык сайта',
    'contact.whatsapp': 'WhatsApp', 'contact.phone': 'Позвонить', 'contact.route': 'Построить маршрут', 'contact.telegram': 'Telegram',
    'contact.reviews': 'Смотреть все отзывы в 2GIS', 'contact.source': 'Откуда узнали',
    'actions.price': 'Узнать стоимость в WhatsApp', 'actions.call': 'Вызвать мастера',
    'mobile.aria': 'Быстрая связь с PRIME IT',
    'cookie.aria': 'Согласие на cookie', 'cookie.text': 'Мы используем cookie Яндекс Метрики и Google Analytics, чтобы понимать, как улучшить сайт. Подробнее — в',
    'cookie.link': 'политике конфиденциальности', 'cookie.deny': 'Отказаться', 'cookie.accept': 'Принять',
    'hero.warranty': 'Гарантия до 1 года.', 'hero.posterAlt': 'Сборка игрового компьютера в PRIME IT',
    'hero.scroll': 'Прокрутите — соберём компьютер', 'hero.build': 'Сборка ПК',
    'marquee.aria': 'Преимущества PRIME IT', 'marquee.outline1': 'Мастер приедет сам',
    'symptoms.eyebrow': 'Начнём с вашей проблемы', 'symptoms.groupAria': 'Выберите проблему устройства',
    'symptoms.emptyTitle': 'Можно просто описать проблему', 'symptoms.emptyText': 'Модель и подробности добавите в сообщении.',
    'symptoms.thinking': 'Подбираем решение', 'symptoms.cause': 'Вероятная причина', 'symptoms.after': 'Точно скажем после бесплатной диагностики.',
    'symptoms.button': 'Узнать причину и стоимость',
    'showcase.price': 'Узнать цену', 'common.more': 'Подробнее',
    'price.after': 'После диагностики', 'price.free': 'бесплатно',
    'book.eyebrow': 'Прайс', 'book.leftTitle': 'Прайс', 'book.count': n => n + ' услуг · диагностика бесплатно',
    'book.cover': 'Прайс', 'book.hint': 'Листайте', 'book.back': 'Мастер приедет сам.',
    'book.role': 'журнал услуг', 'book.aria': (p, n) => 'Прайс PRIME IT, страница ' + p + ' из ' + n,
    'book.prev': 'Предыдущая страница', 'book.next': 'Следующая страница', 'book.tabs': 'Услуги',
    'book.noteDefault': 'Точная стоимость — после бесплатной диагностики.', 'book.noteFree': 'Диагностика — бесплатно.',
    'book.ask': 'Узнать цену', 'book.diag0': 'диагностика 0 ₸',
    'licenses.aria': 'Лицензионные программы', 'licenses.title': 'Лицензии и профессиональные программы',
    'licenses.sub': 'Windows, Office, Autodesk, Adobe, Kaspersky · Возможна удалённая установка',
    'licenses.note': 'Стоимость зависит от версии, типа и срока лицензии — уточните её в WhatsApp перед покупкой.',
    'licenses.price': 'Цена по запросу', 'licenses.ask': 'Узнать стоимость',
    'reviews.eyebrow': 'Обратная связь', 'reviews.source': 'Источник: 2GIS', 'reviews.from': 'Отзыв в 2GIS',
    'reviews.rating': r => 'Оценка автора в 2GIS: ' + r + ' из 5', 'reviews.original': 'Оригинал в 2GIS',
    'reviews.emptyTitle': 'Посмотрите отзывы о PRIME IT', 'reviews.emptyText': 'Откройте PRIME IT в 2GIS: там можно прочитать отзывы и узнать о впечатлениях клиентов.',
    'reviews.followup': 'Остались вопросы о вашей технике?', 'reviews.discuss': 'Обсудить проблему',
    'process.eyebrow': 'Понятно на каждом этапе', 'process.ctaTitle': 'Начнём с вашей техники.',
    'process.ctaText': 'Напишите о проблеме — поможем определить следующий шаг.', 'process.ctaLink': 'Обсудить мою проблему',
    'faq.eyebrow': 'Перед обращением', 'faq.text': 'Уточним детали по вашей модели и ситуации.', 'faq.ask': 'Задать свой вопрос',
    'location.free': 'Диагностика — бесплатно.', 'location.call': 'Позвонить', 'location.route': 'Маршрут в 2GIS', 'location.reviews': 'Отзывы о нас в 2GIS',
    'visit.short': 'Время выезда согласуем по звонку.',
    'crumbs.aria': 'Хлебные крошки', 'crumbs.home': 'Главная',
    'service.eyebrow': 'PRIME IT · Бесплатная диагностика',
    'service.noteDefault': 'Точную стоимость согласуем после проверки.', 'service.noteFree': 'Стоимость ремонта согласуем после бесплатной диагностики.',
    'service.approach': 'Подход к работе', 'service.includes': 'Что входит в услугу', 'service.when': 'Когда стоит обратиться',
    'service.unsure': 'Не уверены, что нужно вашему устройству? Диагностика бесплатная — даже при отказе от ремонта.',
    'service.faq': name => 'Вопросы: ' + name.toLowerCase(), 'service.relatedEyebrow': 'Может пригодиться', 'service.related': 'Связанные услуги',
    'service.all': 'Все услуги PRIME IT',
    'footer.tagline': type => type + ' в Алматы', 'footer.navAria': 'Услуги PRIME IT', 'footer.licenses': 'Лицензии и программы',
    'footer.contacts': 'Контакты', 'footer.photos': 'Фотоматериалы', 'footer.free': 'Диагностика — бесплатно', 'footer.legalAddress': 'Юр. адрес',
    'footer.cookie': 'Настройки cookie', 'footer.noCookie': 'Сайт не использует рекламные cookie',
    'notFound.title': 'Страница не найдена', 'notFound.text': 'Услуга могла переехать. Все направления ремонта собраны на главной странице.',
    'notFound.home': 'На главную', 'notFound.ask': 'Спросить в WhatsApp',
    'source.google': 'Google', 'source.yandex': 'Яндекс', 'source.2gis': '2ГИС', 'source.gbp': 'Google Карты', 'source.yandexmaps': 'Яндекс Карты', 'source.flyer': 'Листовка', 'source.card': 'Визитка', 'source.qr': 'QR-код',
  },
};

// Подписи на казахском и английском приходят вместе с переводом страницы (src/i18n/packs.js).
export function t(key, ...args) {
  const value = pack()?.ui[key] ?? ui.ru[key];
  if (value === undefined) throw new Error('Missing UI string: ' + key);
  return typeof value === 'function' ? value(...args) : value;
}
export const uiStrings = ui;
