import { brand } from '../data/brand.js';
import { pack } from '../i18n/data.js';
export const greeting = 'Здравствуйте! Пишу с сайта PRIME IT.';
const ru = {
  hero: greeting + ' Хочу вызвать мастера на бесплатную диагностику. Подскажите, когда возможен выезд.',
  question: greeting + ' Хочу уточнить условия ремонта и бесплатной диагностики.',
  contact: greeting + ' Хочу уточнить стоимость и согласовать время выезда мастера.',
  service: title => greeting + ' Интересует ремонт/услуга: ' + title + '. Подскажите, пожалуйста, стоимость и когда возможен выезд мастера?\n\nМодель устройства:\nКомментарий:',
  symptom: title => greeting + ' Проблема: ' + (title || 'нужна помощь с компьютером или ноутбуком') + '. Хочу пройти бесплатную диагностику и узнать стоимость ремонта.\n\nМодель устройства:\nКомментарий:',
  license: name => greeting + ' Интересует лицензия: ' + name + '. Подскажите, пожалуйста, стоимость и условия установки.',
};
// Текст сообщения — на языке страницы, с которой пишет клиент.
const local = () => pack()?.messages;
const text = key => { const m = local(); return m ? m.greeting + ' ' + m[key] : ru[key]; };
const fn = key => value => { const m = local(); return m ? m.greeting + ' ' + m[key](value) : ru[key](value); };
export const messages = {
  get hero() { return text('hero'); },
  get question() { return text('question'); },
  get contact() { return text('contact'); },
  service: fn('service'),
  symptom: fn('symptom'),
  license: fn('license'),
};
export function whatsappUrl(message = messages.hero) {
  return 'https://wa.me/' + brand.whatsapp + '?text=' + encodeURIComponent(message);
}
