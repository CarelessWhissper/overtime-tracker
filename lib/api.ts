export type OtEntry = {
  id: number;
  date: string;
  startTime: string;
  endTime: string;
  hoursMinutes: number;
  description: string;
  projectTag: string | null;
  createdAt: number;
  updatedAt: number;
  submittedAt: number | null;
};

export type OtEntryInput = {
  date: string;
  startTime: string;
  endTime: string;
  description: string;
  projectTag?: string | null;
};
