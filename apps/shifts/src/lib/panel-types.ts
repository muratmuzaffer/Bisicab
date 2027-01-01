export interface BoardingEntry {
  id: string;
  tripDate: string; // YYYY-MM-DD
  personnelName: string;
  boardingStop: string;
  alightingStop: string;
  offRoute: string | null;
  women: number;
  men: number;
  children: number;
  paymentMethod: string;
  priceTry: number;
  messageText: string;
  createdAt: string;
}

export interface CreateBoardingInput {
  tripDate?: string;
  personnelName: string;
  boardingStop: string;
  alightingStop: string;
  /** Ara duraklar (başlangıç/varış hariç) */
  viaStops?: string[];
  offRoute?: string | null;
  women: number;
  men: number;
  children: number;
  priceTry?: number;
}
