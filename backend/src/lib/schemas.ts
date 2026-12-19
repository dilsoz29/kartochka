import { z } from 'zod';

export const DECK_CATEGORIES = [
  'Ingliz tili',
  'Rus tili',
  'Koreys tili',
  'Turk tili',
  'Nemis tili',
  'Boshqa',
] as const;

export type DeckCategory = (typeof DECK_CATEGORIES)[number];

export const positiveIntParamSchema = z.coerce
  .number({ message: "ID butun son bo'lishi kerak" })
  .int("ID butun son bo'lishi kerak")
  .positive("ID musbat butun son bo'lishi kerak");

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const registerSchema = z.object({
  email: z
    .string({ message: "Email matn ko'rinishida bo'lishi kerak" })
    .trim()
    .toLowerCase()
    .email("Yaroqli email manzil kiriting"),
  name: z
    .string({ message: "Ism matn ko'rinishida bo'lishi kerak" })
    .trim()
    .min(1, "Ism bo'sh bo'lmasligi kerak")
    .max(60, "Ism ko'pi bilan 60 ta belgidan iborat bo'lishi kerak"),
  password: z
    .string({ message: "Parol matn ko'rinishida bo'lishi kerak" })
    .min(6, "Parol kamida 6 ta belgidan iborat bo'lishi kerak")
    .max(100, "Parol ko'pi bilan 100 ta belgidan iborat bo'lishi kerak"),
});

export const loginSchema = z.object({
  email: z
    .string({ message: "Email matn ko'rinishida bo'lishi kerak" })
    .trim()
    .toLowerCase()
    .email("Yaroqli email manzil kiriting"),
  password: z
    .string({ message: "Parol kiritilishi shart" })
    .min(1, "Parol bo'sh bo'lmasligi kerak"),
});

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Ism bo'sh bo'lmasligi kerak")
      .max(60, "Ism ko'pi bilan 60 ta belgidan iborat bo'lishi kerak")
      .optional(),
    reminderTime: z
      .string()
      .trim()
      .regex(timeRegex, "Vaqt HH:MM formatida bo'lishi kerak (masalan, 20:00)")
      .optional(),
    remindersEnabled: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Yangilash uchun kamida bitta maydon yuborilishi kerak',
  });

export const createDeckSchema = z.object({
  title: z
    .string({ message: "Sarlavha matn ko'rinishida bo'lishi kerak" })
    .trim()
    .min(1, "Sarlavha bo'sh bo'lmasligi kerak")
    .max(60, "Sarlavha ko'pi bilan 60 ta belgidan iborat bo'lishi kerak"),
  description: z
    .string()
    .trim()
    .max(300, "Tavsif ko'pi bilan 300 ta belgidan iborat bo'lishi kerak")
    .optional()
    .default(''),
  category: z
    .enum(DECK_CATEGORIES, {
      message: `Kategoriya quyidagilardan biri bo'lishi kerak: ${DECK_CATEGORIES.join(', ')}`,
    })
    .optional()
    .default('Ingliz tili'),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Rang #RRGGBB ko'rinishidagi hex formatda bo'lishi kerak")
    .optional()
    .default('#2563eb'),
  dailyGoal: z.coerce
    .number()
    .int("Kunlik maqsad butun son bo'lishi kerak")
    .min(1, "Kunlik maqsad kamida 1 ta so'z bo'lishi kerak")
    .max(200, "Kunlik maqsad ko'pi bilan 200 ta so'z bo'lishi kerak")
    .optional()
    .default(15),
  reminderTime: z
    .string()
    .trim()
    .regex(timeRegex, "Eslatma vaqti HH:MM formatida bo'lishi kerak")
    .optional()
    .default('20:00'),
});

export const updateDeckSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Sarlavha bo'sh bo'lmasligi kerak")
      .max(60, "Sarlavha ko'pi bilan 60 ta belgidan iborat bo'lishi kerak")
      .optional(),
    description: z
      .string()
      .trim()
      .max(300, "Tavsif ko'pi bilan 300 ta belgidan iborat bo'lishi kerak")
      .optional(),
    category: z
      .enum(DECK_CATEGORIES, {
        message: `Kategoriya quyidagilardan biri bo'lishi kerak: ${DECK_CATEGORIES.join(', ')}`,
      })
      .optional(),
    color: z
      .string()
      .trim()
      .regex(/^#[0-9a-fA-F]{6}$/, "Rang #RRGGBB ko'rinishidagi hex formatda bo'lishi kerak")
      .optional(),
    dailyGoal: z.coerce
      .number()
      .int("Kunlik maqsad butun son bo'lishi kerak")
      .min(1, "Kunlik maqsad kamida 1 ta so'z bo'lishi kerak")
      .max(200, "Kunlik maqsad ko'pi bilan 200 ta so'z bo'lishi kerak")
      .optional(),
    reminderTime: z
      .string()
      .trim()
      .regex(timeRegex, "Eslatma vaqti HH:MM formatida bo'lishi kerak")
      .optional(),
    isArchived: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Yangilash uchun kamida bitta maydon yuborilishi kerak',
  });

export const archiveDeckSchema = z.object({
  isArchived: z.boolean({ message: "isArchived boolean bo'lishi kerak" }),
});

export const listDecksQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  category: z.string().trim().optional(),
  q: z.string().trim().optional(),
  archived: z
    .enum(['true', 'false', 'all'])
    .optional()
    .transform((v) => (v === 'true' ? true : v === 'false' ? false : undefined)),
});

export const createWordSchema = z.object({
  term: z
    .string({ message: "So'z matn ko'rinishida bo'lishi kerak" })
    .trim()
    .min(1, "So'z bo'sh bo'lmasligi kerak")
    .max(100, "So'z ko'pi bilan 100 ta belgidan iborat bo'lishi kerak"),
  translation: z
    .string({ message: "Tarjima matn ko'rinishida bo'lishi kerak" })
    .trim()
    .min(1, "Tarjima bo'sh bo'lmasligi kerak")
    .max(200, "Tarjima ko'pi bilan 200 ta belgidan iborat bo'lishi kerak"),
  example: z
    .string()
    .trim()
    .max(300, "Misol ko'pi bilan 300 ta belgidan iborat bo'lishi kerak")
    .optional()
    .default(''),
});

export const bulkCreateWordsSchema = z.object({
  words: z
    .array(createWordSchema, { message: "words ro'yxat ko'rinishida bo'lishi kerak" })
    .min(1, "Kamida 1 ta so'z yuborilishi kerak")
    .max(100, "Bir vaqtda ko'pi bilan 100 ta so'z qo'shish mumkin"),
});

export const updateWordSchema = z
  .object({
    term: z
      .string()
      .trim()
      .min(1, "So'z bo'sh bo'lmasligi kerak")
      .max(100, "So'z ko'pi bilan 100 ta belgidan iborat bo'lishi kerak")
      .optional(),
    translation: z
      .string()
      .trim()
      .min(1, "Tarjima bo'sh bo'lmasligi kerak")
      .max(200, "Tarjima ko'pi bilan 200 ta belgidan iborat bo'lishi kerak")
      .optional(),
    example: z
      .string()
      .trim()
      .max(300, "Misol ko'pi bilan 300 ta belgidan iborat bo'lishi kerak")
      .optional(),
    level: z
      .number()
      .int("Daraja butun son bo'lishi kerak")
      .min(0, "Daraja 0 dan kichik bo'lmasligi kerak")
      .max(5, "Daraja 5 dan katta bo'lmasligi kerak")
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Yangilash uchun kamida bitta maydon yuborilishi kerak',
  });

export const listWordsQuerySchema = z.object({
  q: z.string().trim().optional(),
  level: z.coerce
    .number()
    .int("Daraja butun son bo'lishi kerak")
    .min(0, "Daraja 0–5 oralig'ida bo'lishi kerak")
    .max(5, "Daraja 0–5 oralig'ida bo'lishi kerak")
    .optional(),
  due: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const reviewWordSchema = z.object({
  result: z.enum(['known', 'unknown'], {
    message: "Natija faqat 'known' yoki 'unknown' bo'lishi mumkin",
  }),
});
