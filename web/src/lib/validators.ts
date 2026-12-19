import { z } from 'zod';
import { DECK_CATEGORIES } from '../types/api';

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const loginFormSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Yaroqli email manzil kiriting"),
  password: z.string().min(1, "Parol kiritilishi shart"),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

export const registerFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Ism bo'sh bo'lmasligi kerak")
    .max(60, "Ism ko'pi bilan 60 ta belgidan iborat bo'lishi kerak"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Yaroqli email manzil kiriting"),
  password: z
    .string()
    .min(6, "Parol kamida 6 ta belgidan iborat bo'lishi kerak")
    .max(100, "Parol ko'pi bilan 100 ta belgidan iborat bo'lishi kerak"),
});

export type RegisterFormValues = z.infer<typeof registerFormSchema>;

export const deckFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Sarlavha bo'sh bo'lmasligi kerak")
    .max(60, "Sarlavha ko'pi bilan 60 ta belgidan iborat bo'lishi kerak"),
  description: z
    .string()
    .trim()
    .max(300, "Tavsif ko'pi bilan 300 ta belgidan iborat bo'lishi kerak"),
  category: z.enum(DECK_CATEGORIES, {
    message: "Kategoriyani tanlang",
  }),
  dailyGoal: z
    .number({ message: "Kunlik maqsad butun son bo'lishi kerak" })
    .int("Kunlik maqsad butun son bo'lishi kerak")
    .min(1, "Kamida 1 ta so'z bo'lishi kerak")
    .max(200, "Ko'pi bilan 200 ta so'z bo'lishi kerak"),
  reminderTime: z
    .string()
    .trim()
    .regex(timeRegex, "Vaqt HH:MM formatida bo'lishi kerak (masalan, 20:00)"),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Rang #RRGGBB formatida bo'lishi kerak"),
});

export type DeckFormValues = z.infer<typeof deckFormSchema>;

export const wordFormSchema = z.object({
  term: z
    .string()
    .trim()
    .min(1, "So'z bo'sh bo'lmasligi kerak")
    .max(100, "So'z ko'pi bilan 100 ta belgidan iborat bo'lishi kerak"),
  translation: z
    .string()
    .trim()
    .min(1, "Tarjima bo'sh bo'lmasligi kerak")
    .max(200, "Tarjima ko'pi bilan 200 ta belgidan iborat bo'lishi kerak"),
  example: z
    .string()
    .trim()
    .max(300, "Misol ko'pi bilan 300 ta belgidan iborat bo'lishi kerak"),
});

export type WordFormValues = z.infer<typeof wordFormSchema>;

export const profileFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Ism bo'sh bo'lmasligi kerak")
    .max(60, "Ism ko'pi bilan 60 ta belgidan iborat bo'lishi kerak"),
  reminderTime: z
    .string()
    .trim()
    .regex(timeRegex, "Vaqt HH:MM formatida bo'lishi kerak (masalan, 20:00)"),
  remindersEnabled: z.boolean(),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export interface ParsedBulkResult {
  items: Array<{ term: string; translation: string; example: string }>;
  errors: string[];
}

export function parseBulkWordsText(rawText: string): ParsedBulkResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const items: ParsedBulkResult['items'] = [];
  const errors: string[] = [];

  lines.forEach((line, idx) => {
    const separatorMatch = line.match(/\s+[-–—]\s+|[-–—]/);
    if (!separatorMatch || separatorMatch.index === undefined) {
      errors.push(`${idx + 1}-qator: "so'z - tarjima" formatida yozing`);
      return;
    }

    const sepIdx = separatorMatch.index;
    const sepLen = separatorMatch[0].length;
    const term = line.slice(0, sepIdx).trim();
    const rest = line.slice(sepIdx + sepLen).trim();

    if (!term || !rest) {
      errors.push(`${idx + 1}-qator: so'z ham, tarjima ham bo'sh bo'lmasligi kerak`);
      return;
    }

    const [translationPart, examplePart] = rest.split('|').map((s) => s.trim());
    if (!translationPart) {
      errors.push(`${idx + 1}-qator: tarjima bo'sh bo'lmasligi kerak`);
      return;
    }

    items.push({
      term: term.slice(0, 100),
      translation: translationPart.slice(0, 200),
      example: (examplePart ?? '').slice(0, 300),
    });
  });

  if (items.length > 100) {
    errors.push("Bir vaqtda ko'pi bilan 100 ta so'z qo'shish mumkin");
  }

  return { items, errors };
}
