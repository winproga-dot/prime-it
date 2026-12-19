import { getContent } from '../data/content.js';
import SplitWords from './SplitWords.jsx';
import { useEffect, useState } from 'react';
import { track } from '../utils/analytics.js';
import { messages } from '../utils/whatsapp.js';
import ContactLink from './ContactLink.jsx';
import Icon from './Icon.jsx';
import { pack } from '../i18n/data.js';
import { localePath } from '../i18n/lang.js';
import { t } from '../i18n/ui.js';
// Ключ симптома — русское название (оно же уходит в аналитику, чтобы отчёты не делились по языкам).
const symptoms = [
  ['power','Power','Не включается'],['slow','Gauge','Тормозит'],['heat','Fan','Сильно греется'],['screen','PanelTop','Разбит экран'],
  ['shutdown','Zap','Выключается'],['windows','Monitor','Проблема с Windows'],['upgrade','MemoryStick','Нужен апгрейд'],['other','CircleHelp','Другая проблема'],
];
const idByLabel = Object.fromEntries(symptoms.map(([id,, label]) => [label, id]));
// Название симптома на языке страницы.
export function symptomLabel(label) {
  const local = pack()?.symptoms[idByLabel[label]];
  return local ? local[0] : label;
}
// Подсказка «ассистента»: вероятная причина и с чего начать. Точная причина — после бесплатной диагностики.
const hints = {
  'Не включается': ['Питание, аккумулятор или плата', 'Ремонт ноутбуков и ПК', 'после диагностики', '/remont-noutbukov-almaty/'],
  'Тормозит': ['Пыль, старый HDD или мало памяти', 'Ускорение: SSD и ОЗУ', 'от 12 000 ₸', '/upgrade-noutbuka-kompyutera-almaty/'],
  'Сильно греется': ['Пыль и высохшая термопаста', 'Чистка и замена термопасты', 'от 10 000 ₸', '/chistka-noutbuka-almaty/'],
  'Разбит экран': ['Повреждена матрица', 'Замена матрицы', 'от 10 000 ₸ + деталь', '/zamena-matricy-noutbuka-almaty/'],
  'Выключается': ['Перегрев или неисправное питание', 'Чистка и проверка питания', 'от 10 000 ₸', '/chistka-noutbuka-almaty/'],
  'Проблема с Windows': ['Сбой системы или драйверов', 'Установка Windows', 'от 10 000 ₸', '/ustanovka-windows-almaty/'],
  'Нужен апгрейд': ['Подберём совместимые SSD и ОЗУ', 'Апгрейд SSD и ОЗУ', 'от 12 000 ₸', '/upgrade-noutbuka-kompyutera-almaty/'],
  'Другая проблема': ['Выясним на диагностике', 'Бесплатная диагностика', 'бесплатно', '/remont-noutbukov-almaty/'],
};
export default function Symptoms({ selected = '', onSelect }) {
  const [thinking, setThinking] = useState(false);
  useEffect(() => {
    if (!selected) return;
    setThinking(true);
    const timer = setTimeout(() => setThinking(false), 900);
    return () => clearTimeout(timer);
  }, [selected]);
  const base = selected && hints[selected];
  const local = selected && pack()?.symptoms[idByLabel[selected]];
  // [причина, услуга, цена, ссылка] — тексты по языку, ссылка общая.
  const hint = base && (local ? [local[1], local[2], local[3], base[3]] : base);
  return <section className="section container" id="estimate" aria-labelledby="symptoms-title">
    <div className="symptoms-panel" data-reveal>
      <div className="section-heading"><div><p className="eyebrow">{t('symptoms.eyebrow')}</p><SplitWords as="h2" id="symptoms-title" text={getContent().symptoms.title} />
        <p>{getContent().symptoms.subtitle}</p></div>
      </div>
      <div className="symptom-grid" role="group" aria-label={t('symptoms.groupAria')}>
        {symptoms.map(([, icon, label]) => <button key={label} className={'symptom-button ' + (selected === label ? 'selected' : '')}
          type="button" aria-pressed={selected === label} onClick={() => { onSelect(label); track('symptom_selected', { symptom: label }); }}>
          <Icon name={icon} size={24} /><span>{symptomLabel(label)}</span><Icon name={selected === label ? 'Check' : 'ArrowUpRight'} size={17} />
        </button>)}
      </div>
      <div className="symptom-action"><div aria-live="polite" className="assistant">
        {!hint ? <><strong>{t('symptoms.emptyTitle')}</strong><p>{t('symptoms.emptyText')}</p></>
          : thinking ? <p className="assistant-thinking">{t('symptoms.thinking')}<span className="dots"><i>.</i><i>.</i><i>.</i></span></p>
          : <div className="assistant-result" key={selected}>
            <span className="assistant-label">{t('symptoms.cause')}</span><strong>{hint[0]}</strong>
            <p><a href={localePath(hint[3])}>{hint[1]}</a> · {hint[2]}. {t('symptoms.after')}</p>
          </div>}
      </div>
        <ContactLink message={messages.symptom(selected && symptomLabel(selected))} context={{ symptom: selected || 'unknown' }} location="symptoms"
          className="button button-primary">{t('symptoms.button')}</ContactLink>
      </div>
    </div>
  </section>;
}
