export interface MenuItem {
  id: number;
  name: string;
  category: 'Starters' | 'Mains' | 'Desserts' | 'Drinks';
  price: number;
  veg: boolean;
  tag: string;
  desc: string;
  image: string;
}

export interface CartItem extends MenuItem {
  qty: number;
}

export interface Reservation {
  id: string;
  name: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  notes?: string;
}

export interface ReservationPayload {
  name: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  notes: string;
}