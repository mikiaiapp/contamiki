
export type TransactionType = 'EXPENSE' | 'INCOME' | 'TRANSFER';
export type RecurrenceFrequency = 'DAYS' | 'WEEKS' | 'MONTHLY' | 'YEARS';

export interface AccountGroup {
  id: string;
  name: string;
  icon: string;
}

export interface Account {
  id: string;
  name: string;
  initialBalance: number;
  currency: string;
  icon: string;
  groupId: string;
  active?: boolean;
}

export interface Family {
  id: string;
  name: string;
  type: 'EXPENSE' | 'INCOME'; 
  icon: string;
}

export interface Category {
  id: string;
  name: string;
  familyId: string;
  icon: string;
  active?: boolean;
}

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  description: string;
  accountId: string;
  transferAccountId?: string;
  familyId: string;
  categoryId: string;
  type: TransactionType;
  brandIcon?: string;
  attachment?: string;
  isFromRecurrence?: string; 
  isValidated?: boolean;
  isPendingCategorization?: boolean;
  isReviewed?: boolean;
  createdAt?: string; // ISO: momento de creación; desempata el orden dentro del mismo día (más reciente arriba)
}

export interface RecurrentMovement {
  id: string;
  description: string;
  amount: number;
  type: TransactionType;
  accountId: string;
  transferAccountId?: string;
  familyId: string;
  categoryId: string;
  frequency: RecurrenceFrequency;
  interval: number;
  startDate: string;
  nextDueDate: string;
  endDate?: string;
  active: boolean;
}

export interface FavoriteMovement {
  id: string;
  name: string;
  description: string;
  amount: number;
  type: TransactionType;
  accountId: string;
  transferAccountId?: string;
  familyId: string;
  categoryId: string;
  icon?: string;
}

export interface AppState {
  accountGroups: AccountGroup[];
  accounts: Account[];
  families: Family[];
  categories: Category[];
  transactions: Transaction[];
  recurrents?: RecurrentMovement[];
  favorites?: FavoriteMovement[];
}

export type BookColor = 'BLACK' | 'BLUE' | 'ROSE' | 'EMERALD' | 'AMBER' | 'VIOLET';

export interface BookMetadata {
  id: string;
  name: string;
  color: BookColor;
  currency: string;
  logo?: string;
  owner?: string;
  isShared?: boolean;
}

export interface MultiBookState {
  booksMetadata: BookMetadata[];
  currentBookId: string;
  booksData: Record<string, AppState>;
}

export type View = 'RESUMEN' | 'TRANSACTIONS' | 'CHARTS' | 'SETTINGS' | 'AI_INSIGHTS';
export type TimeRange = 'ALL' | 'MONTH' | 'YEAR' | 'CUSTOM';

export interface GlobalFilter {
  timeRange: TimeRange;
  referenceDate: Date;
  customStart: string;
  customEnd: string;
}

export interface SettingsViewProps {
  data: AppState;
  books: BookMetadata[];
  currentBookId: string;
  multiState: MultiBookState;
  onUpdateData: (newData: Partial<AppState>) => void;
  onReplaceFullState: (newState: MultiBookState) => void;
  onNavigateToTransactions?: (filters: any) => void;
  onDeleteBook?: () => void;
  onRefreshData?: () => Promise<void>;
}