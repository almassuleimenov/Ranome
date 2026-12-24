import json
L,T,C,V,D,K,B='https://latentelight.com/','https://tyshahello.win/','https://casa-tori.com/','https://www.vensaone.com/','https://dwell.au/','https://classica-beta.vercel.app/','https://bbf.com/'
A,M='https://ankrahebergement.ca/','https://www.casamomo.at/'
PDF='https://brandbook.local/golosova-18.11.2026.pdf'
def ref(n,u,why,take,genre,out,mot,idea,slug,shot=''):
    return dict(name=n,url=u,found_on='awwwards.com',screenshot=shot,why_fits=why,take=take,genre=genre,outside_industry=out,observed_motion=mot,idea=idea,tokens_file=f'.refcraft/refs/{slug}.json')
refs=[
 ref('Latente',L,'Тёплый свет в темноте: то же, что подсветка фасада Реномэ',['палитра','движение','идея'],'свет, предметный дизайн',True,'Скролл ведёт время от 18:00 к 22:00, лампа поворачивается и загорается; интерфейс почти неподвижен','Время суток как ось прокрутки','latente'),
 ref('Tysha',T,'Архитектура в сумерках, крупная сжатая антиква',['типографика','ритм'],'архитектурное бюро',False,'Полноэкранные кадры сменяются со скроллом, заголовки стоят спокойно','День дома по часам','tysha'),
 ref('Casa Tori',C,'Светлые паузы между тёмными сценами',['светлая пара','сетка'],'отель',True,'Кадры разной величины плывут с разной скоростью вокруг фразы','Фраза в центре, вокруг неё плывут кадры','casatori'),
 ref('Vensa One',V,'Одна башня, нарисованная линиями света',['3D-сцена'],'девелопмент',False,'Модель башни собирается из световых линий и вращается от скролла','Здание сначала линия, потом объём','vensa'),
 ref('Dwell',D,'Сайт дня: одна фраза на экран',['темп','кривые'],'жильё',False,'Слова выезжают по буквам, 0.8s expo-out','Одна мысль на экран','dwell'),
 ref('Классика',K,'Прошлый проект для того же застройщика, заказчик и автор его любят',['кнопки','контакты','подвал'],'девелопмент',False,'Кнопка: заливка поднимается шторкой, знак справа поворачивается; заставка с логотипом открывается занавесом','Один знак проекта живёт в кнопках, списках и заставке','classica'),
 ref('Ankra',A,'Загрузка становится первой сценой',['заставка'],'отдых на природе',True,'Фото видно внутри буквы, форма растёт и раскрывается на весь экран','Смотрим на дом через форму из логотипа','ankra'),
 ref('Casa Momo',M,'Крупное имя поверх кадра, фото поднимается за буквами',['обложка'],'апартаменты',True,'Имя огромными буквами, шапка с одной кнопкой','Имя и снимок в одной плоскости','casamomo'),
]
d=dict(project=dict(name='ЖК «Реномэ»',brief='Одностраничный сайт жилого комплекса в Тольятти, ул. Голосова. Заказчик ООО СЗ «Единение».',audience='Покупатели квартир в Тольятти',tone=['вечерний','статный']),references=refs,direction=dict(
 palette=[
  dict(name='night',value='#1b1510',role='background dark',source=L),dict(name='glow',value='#feeac6',role='text on dark',source=L),
  dict(name='gold',value='#e1be9d',role='accent',source=K),dict(name='stone',value='#b99d8a',role='muted',source=L),
  dict(name='paper',value='#f8f4ef',role='background light',source=C),dict(name='ink',value='#2e2d2b',role='text on light',source=T),
  dict(name='umber',value='#61594e',role='muted on light',source=T)],
 type=[dict(role='display',family='Oranienbaum',weights=[400],size='72px',tracking='-0.02em',leading='0.96',fallback='serif',css_url='https://fonts.googleapis.com/css2?family=Oranienbaum&display=swap',license='Google Fonts (OFL, free); substitute for Instrument Serif, which has no Cyrillic',source=T),
       dict(role='title',family='Oranienbaum',weights=[400],size='116px',tracking='-0.025em',leading='0.9',fallback='serif',css_url='https://fonts.googleapis.com/css2?family=Oranienbaum&display=swap',license='Google Fonts (OFL, free)',source=K),
       dict(role='body',family='Golos Text',weights=[400,500],size='17px',tracking='0em',leading='1.45',fallback='sans-serif',css_url='https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500&display=swap',license='Google Fonts (OFL, free); substitute for Aeonik (commercial)',source=L)],
 motion=[dict(name='reveal',value='cubic-bezier(0.19, 1, 0.22, 1)',duration='800ms',use='заголовки',source=D),dict(name='move',value='cubic-bezier(0.625, 0.05, 0, 1)',duration='600ms',use='смена кадра, планировки',source=L),dict(name='press',value='cubic-bezier(0.16, 1, 0.3, 1)',duration='300ms',use='кнопки, ссылки',source=C),dict(name='curtain',value='cubic-bezier(0.7, 0, 0.4, 1)',duration='800ms',use='заливка кнопок, раскрытие окна',source=K)],
 layout={'content-width':'1360px','section-padding':'160px','radius':'2px','grid':'12 cols, 24px gap','source':T},
 idea=dict(title='Вечер на Голосова',description='Скролл это время. В 17:00 дом стоит в сумерках, к 22:00 по фасаду пробегает световой контур, зажигаются карниз и окна, камера обходит дом.',why_it_fits='Световой контур и подсветка карниза есть на каждом рендере: это главная черта дома.',source=L)),
 compositions=[
  dict(name='A. Вечер на Голосова',pacing_source=L,why='Сайт построен вокруг 3D-дома, который загорается от прокрутки',sections=[
   dict(name='Заставка: окно со световым контуром раскрывается',kind='full-bleed media',screens=1,align='center',note='только при первом входе',source=A),
   dict(name='Дом в 3D, время 17:00-22:00',kind='interactive',screens=5,align='left',note='имя за домом, шкала часов, скролл зажигает свет',source=L),
   dict(name='Фраза во весь экран, свет идёт по словам',kind='giant type',screens=1.6,align='left',source=D),
   dict(name='Детали фасада, четыре кадра',kind='gallery',screens=2,source=C),
   dict(name='Фасад: окно раскрывается на весь экран',kind='full-bleed media',screens=2.4,source=A),
   dict(name='Двор',kind='split',screens=1.4,source=T),
   dict(name='Лобби: проход по кадрам',kind='full-bleed media',screens=4,note='крупное имя места сменяется вместе с кадром',source=T),
   dict(name='Планировки',kind='interactive',screens=1.3,note='список, лист с планом, описание',source=K),
   dict(name='Карта 3D: ночной город',kind='map',screens=1.2,note='улицы светятся, облёт к местам',source=K),
   dict(name='Контакты и заявка',kind='form',screens=1,note='ночь, форма в световом контуре',source=K),
   dict(name='Подвал: ряд окон, загораются под курсором',kind='footer',screens=0.7,source=K)]),
  dict(name='B. Журнал о доме',pacing_source=C,why='Главное в крупных рендерах, 3D только на карте',sections=[
   dict(name='Рендер на весь экран, логотип',kind='full-bleed media',screens=1,align='center',source=T),
   dict(name='О доме',kind='statement',screens=0.8,align='center',source=D),
   dict(name='Альбом рендеров',kind='gallery',screens=2.5,source=C),
   dict(name='Лобби и двор',kind='split',screens=1.2,source=C),
   dict(name='Планировки',kind='table',screens=1.2,items=7,source='content'),
   dict(name='Карта 3D',kind='map',screens=1,source=K),
   dict(name='Заявка и подвал',kind='form',screens=1.1,source='content')])])
json.dump(refs,open('.refcraft/references.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
json.dump(d,open('.refcraft/direction.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
