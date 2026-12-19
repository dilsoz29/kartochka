export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  Today: undefined;
  Decks: undefined;
  Stats: undefined;
  Reminders: undefined;
  Profile: undefined;
};

export type AppStackParamList = {
  MainTabs: undefined;
  DeckDetail: { deckId: number; title?: string };
  DeckForm: { deckId?: number };
  Study: { deckId: number; title?: string };
};
