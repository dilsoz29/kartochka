import { prisma } from '../src/lib/prisma';
import { hashPassword } from '../src/utils/auth';
import { addDaysToDateString, getTashkentToday } from '../src/utils/date';

interface SeedWordItem {
  term: string;
  translation: string;
  example: string;
  level: number;
  correctCount: number;
  wrongCount: number;
  dayOffset: number;
}

interface SeedDeckItem {
  title: string;
  description: string;
  category: string;
  color: string;
  words: SeedWordItem[];
}

function buildSeedData(): SeedDeckItem[] {
  return [
    {
      title: 'IELTS Essential Words',
      description: 'Akademik insho va reading uchun eng ko‘p uchraydigan inglizcha so‘zlar.',
      category: 'Ingliz tili',
      color: '#2563eb',
      words: [
        {
          term: 'ubiquitous',
          translation: 'hamma joyda mavjud, keng tarqalgan',
          example: 'Smartphones have become ubiquitous in modern classrooms.',
          level: 0,
          correctCount: 0,
          wrongCount: 3,
          dayOffset: -1,
        },
        {
          term: 'mitigate',
          translation: 'yumshatmoq, kamaytirmoq',
          example: 'Green spaces help mitigate urban heat.',
          level: 0,
          correctCount: 1,
          wrongCount: 2,
          dayOffset: 0,
        },
        {
          term: 'ambiguous',
          translation: 'noaniq, ikki ma’noli',
          example: 'The instructions in the prompt were somewhat ambiguous.',
          level: 1,
          correctCount: 1,
          wrongCount: 2,
          dayOffset: 0,
        },
        {
          term: 'ephemeral',
          translation: 'o‘tkinchi, qisqa muddatli',
          example: 'Social media trends are often ephemeral.',
          level: 1,
          correctCount: 2,
          wrongCount: 1,
          dayOffset: -2,
        },
        {
          term: 'pragmatic',
          translation: 'amaliy, realistik',
          example: 'We need a pragmatic approach to solve this issue.',
          level: 2,
          correctCount: 3,
          wrongCount: 1,
          dayOffset: 0,
        },
        {
          term: 'scrutinize',
          translation: 'sinchiklab tekshirmoq',
          example: 'Reviewers scrutinize every figure in the report.',
          level: 2,
          correctCount: 2,
          wrongCount: 0,
          dayOffset: 0,
        },
        {
          term: 'alleviate',
          translation: 'yengillashtirmoq',
          example: 'Public transit can alleviate traffic congestion.',
          level: 2,
          correctCount: 3,
          wrongCount: 1,
          dayOffset: 2,
        },
        {
          term: 'coherent',
          translation: 'izchil, mantiqan bog‘langan',
          example: 'She presented a coherent argument during the debate.',
          level: 3,
          correctCount: 4,
          wrongCount: 1,
          dayOffset: 3,
        },
        {
          term: 'discrepancy',
          translation: 'tafovut, nomuvofiqlik',
          example: 'There was a discrepancy between the two invoices.',
          level: 3,
          correctCount: 3,
          wrongCount: 0,
          dayOffset: 4,
        },
        {
          term: 'fluctuate',
          translation: 'o‘zgarib turmoq, tebranmoq',
          example: 'Temperatures fluctuate sharply in the desert.',
          level: 3,
          correctCount: 4,
          wrongCount: 1,
          dayOffset: 2,
        },
        {
          term: 'innovative',
          translation: 'yangilik kirituvchi, innovatsion',
          example: 'The startup proposed an innovative solar battery.',
          level: 4,
          correctCount: 6,
          wrongCount: 0,
          dayOffset: 6,
        },
        {
          term: 'sustainable',
          translation: 'barqaror, uzoq muddat davom etadigan',
          example: 'Sustainable farming protects soil fertility.',
          level: 4,
          correctCount: 5,
          wrongCount: 1,
          dayOffset: 7,
        },
        {
          term: 'exacerbate',
          translation: 'yanada og‘irlashtirmoq',
          example: 'Lack of sleep can exacerbate stress levels.',
          level: 4,
          correctCount: 5,
          wrongCount: 0,
          dayOffset: 5,
        },
        {
          term: 'inevitable',
          translation: 'muqarrar, qochib bo‘lmaydigan',
          example: 'Change is an inevitable part of technological growth.',
          level: 5,
          correctCount: 8,
          wrongCount: 0,
          dayOffset: 12,
        },
        {
          term: 'profound',
          translation: 'chuqur, teran',
          example: 'The book had a profound impact on my worldview.',
          level: 5,
          correctCount: 7,
          wrongCount: 1,
          dayOffset: 14,
        },
      ],
    },
    {
      title: "Kundalik Ruscha Ibora va So'zlar",
      description: 'Muloqotda va ish joyida eng ko‘p ishlatiladigan ruscha so‘zlar.',
      category: 'Rus tili',
      color: '#16a34a',
      words: [
        {
          term: 'достоверность',
          translation: 'ishonchlilik, haqiqatga moslik',
          example: 'Нужно проверить достоверность этих данных.',
          level: 0,
          correctCount: 0,
          wrongCount: 2,
          dayOffset: 0,
        },
        {
          term: 'согласовать',
          translation: 'kelishib olmoq, tasdiqlatmoq',
          example: 'Нам нужно согласовать время встречи.',
          level: 0,
          correctCount: 1,
          wrongCount: 3,
          dayOffset: -1,
        },
        {
          term: 'преимущество',
          translation: 'ustunlik, afzallik',
          example: 'Знание языков даёт большое преимущество.',
          level: 1,
          correctCount: 2,
          wrongCount: 1,
          dayOffset: 0,
        },
        {
          term: 'уточнить',
          translation: 'aniqlashtirmoq',
          example: 'Позвольте уточнить детали заказа.',
          level: 1,
          correctCount: 1,
          wrongCount: 1,
          dayOffset: 0,
        },
        {
          term: 'отложить',
          translation: 'kechiktirmoq, keyinga qoldirmoq',
          example: 'Поездку пришлось отложить на неделю.',
          level: 2,
          correctCount: 2,
          wrongCount: 0,
          dayOffset: 0,
        },
        {
          term: 'ответственность',
          translation: 'mas’uliyat',
          example: 'Он всегда берёт ответственность за результат.',
          level: 2,
          correctCount: 3,
          wrongCount: 1,
          dayOffset: 2,
        },
        {
          term: 'впечатление',
          translation: 'taassurot',
          example: 'Город произвёл на нас сильное впечатление.',
          level: 2,
          correctCount: 3,
          wrongCount: 0,
          dayOffset: 2,
        },
        {
          term: 'разнообразие',
          translation: 'xilma-xillik',
          example: 'В меню представлено большое разнообразие блюд.',
          level: 3,
          correctCount: 4,
          wrongCount: 1,
          dayOffset: 3,
        },
        {
          term: 'поддержать',
          translation: 'qo‘llab-quvvatlamoq',
          example: 'Коллеги решили поддержать новую инициативу.',
          level: 3,
          correctCount: 4,
          wrongCount: 0,
          dayOffset: 4,
        },
        {
          term: 'преодолеть',
          translation: 'yengib o‘tmoq',
          example: 'Команда смогла преодолеть все трудности.',
          level: 3,
          correctCount: 3,
          wrongCount: 1,
          dayOffset: 3,
        },
        {
          term: 'благодарность',
          translation: 'minnatdorchilik',
          example: 'Выражаю искреннюю благодарность за помощь.',
          level: 4,
          correctCount: 5,
          wrongCount: 0,
          dayOffset: 7,
        },
        {
          term: 'настойчивость',
          translation: 'qat’iyatlilik, tirishqoqlik',
          example: 'Успех приходит благодаря настойчивости.',
          level: 4,
          correctCount: 6,
          wrongCount: 1,
          dayOffset: 6,
        },
        {
          term: 'своевременно',
          translation: 'o‘z vaqtida',
          example: 'Важно своевременно сдавать отчёты.',
          level: 5,
          correctCount: 7,
          wrongCount: 0,
          dayOffset: 13,
        },
      ],
    },
    {
      title: 'Turk Tili A1 Asoslari',
      description: 'Boshlang‘ich daraja uchun kundalik turkcha so‘zlar, fe’l va iboralar.',
      category: 'Turk tili',
      color: '#dc2626',
      words: [
        {
          term: 'merhaba',
          translation: 'salom',
          example: 'Sabahları sınıfta merhaba deriz.',
          level: 0,
          correctCount: 0,
          wrongCount: 2,
          dayOffset: 0,
        },
        {
          term: 'teşekkür ederim',
          translation: 'rahmat',
          example: 'Yardımınız için teşekkür ederim.',
          level: 0,
          correctCount: 1,
          wrongCount: 3,
          dayOffset: -1,
        },
        {
          term: 'günaydın',
          translation: 'xayrli tong',
          example: 'Günaydın, nasılsınız?',
          level: 1,
          correctCount: 2,
          wrongCount: 2,
          dayOffset: 0,
        },
        {
          term: 'iyi akşamlar',
          translation: 'xayrli kech',
          example: 'İyi akşamlar, yarın görüşürüz.',
          level: 1,
          correctCount: 1,
          wrongCount: 1,
          dayOffset: 0,
        },
        {
          term: 'kitap',
          translation: 'kitob',
          example: 'Bu akşam yeni bir kitap okuyacağım.',
          level: 2,
          correctCount: 2,
          wrongCount: 0,
          dayOffset: 0,
        },
        {
          term: 'öğrenmek',
          translation: 'o‘rganmoq',
          example: 'Her gün Türkçe öğrenmek istiyorum.',
          level: 2,
          correctCount: 3,
          wrongCount: 1,
          dayOffset: 2,
        },
        {
          term: 'kütüphane',
          translation: 'kutubxona',
          example: 'Hafta sonu kütüphanede çalışıyorum.',
          level: 3,
          correctCount: 4,
          wrongCount: 0,
          dayOffset: 4,
        },
        {
          term: 'otobüs',
          translation: 'avtobus',
          example: 'Okula otobüs ile gidiyorum.',
          level: 3,
          correctCount: 3,
          wrongCount: 1,
          dayOffset: 3,
        },
        {
          term: 'hatırlamak',
          translation: 'eslamoq',
          example: 'Yeni kelimeleri hatırlamak için tekrar ediyorum.',
          level: 3,
          correctCount: 4,
          wrongCount: 1,
          dayOffset: 3,
        },
        {
          term: 'önemli',
          translation: 'muhim',
          example: 'Sınav için düzenli çalışmak çok önemli.',
          level: 4,
          correctCount: 6,
          wrongCount: 0,
          dayOffset: 7,
        },
        {
          term: 'çalışmak',
          translation: 'ishlamoq, mashg‘ulot qilmoq',
          example: 'Her gün çok çalışmak gerekiyor.',
          level: 4,
          correctCount: 5,
          wrongCount: 0,
          dayOffset: 6,
        },
        {
          term: 'mutlu',
          translation: 'baxtli',
          example: 'Ailemle birlikte olunca çok mutluyum.',
          level: 5,
          correctCount: 8,
          wrongCount: 0,
          dayOffset: 14,
        },
      ],
    },
  ];
}

export async function seedDatabaseIfEmpty(): Promise<void> {
  const userCount = await prisma.user.count();
  if (userCount > 0) {
    return;
  }

  const demoPassword = process.env.SEED_DEMO_PASSWORD || 'Talaba123!';
  const demoUser = await prisma.user.create({
    data: {
      email: 'talaba@flashcards.uz',
      name: 'Talaba',
      passwordHash: hashPassword(demoPassword),
    },
  });

  const today = getTashkentToday();
  const decks = buildSeedData();

  for (const deckItem of decks) {
    await prisma.deck.create({
      data: {
        userId: demoUser.id,
        title: deckItem.title,
        description: deckItem.description,
        category: deckItem.category,
        color: deckItem.color,
        words: {
          create: deckItem.words.map((w) => ({
            term: w.term,
            translation: w.translation,
            example: w.example,
            level: w.level,
            correctCount: w.correctCount,
            wrongCount: w.wrongCount,
            nextReviewDate: addDaysToDateString(today, w.dayOffset),
            lastReviewedAt: w.correctCount + w.wrongCount > 0 ? new Date() : null,
          })),
        },
      },
    });
  }
}

const isExecutedDirectly =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.includes('seed');

if (isExecutedDirectly) {
  seedDatabaseIfEmpty()
    .then(async () => {
      console.log('Seed completed successfully.');
      await prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error('Seed failed:', err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
