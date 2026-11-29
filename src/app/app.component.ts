import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CartItem,
  MenuItem,
  Reservation,
  ReservationPayload
} from './models/restaurant.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './app.component.html'
})
export class AppComponent implements OnInit {
  private readonly STORAGE_KEY = 'saffron_ember_reservations_v1';

  // Menu Data
  menu = signal<MenuItem[]>([
    { id: 1, name: 'Truffle Wild Mushroom Bruschetta', category: 'Starters', price: 12, veg: true, tag: 'Chef Special', desc: 'Grilled sourdough topped with roasted forest mushrooms, garlic confit, and truffle oil.', image: '🍄' },
    { id: 2, name: 'Chargrilled Tandoori Prawns', category: 'Starters', price: 16, veg: false, tag: 'Popular', desc: 'Jumbo prawns marinated in smoked paprika, saffron yogurt, and charred lemon.', image: '🍤' },
    { id: 3, name: 'Smoked Saffron Butter Chicken', category: 'Mains', price: 22, veg: false, tag: 'Signature', desc: 'Slow-simmered heirloom tomato velouté, fenugreek, and flaky garlic naan.', image: '🍛' },
    { id: 4, name: 'Handmade Burrata & Pesto Ravioli', category: 'Mains', price: 20, veg: true, tag: 'Popular', desc: 'Fresh egg pasta filled with creamy burrata, basil pine-nut pesto, and aged parmesan.', image: '🍝' },
    { id: 5, name: 'Wood-Fired Herb Crusted Salmon', category: 'Mains', price: 26, veg: false, tag: 'Chef Special', desc: 'Atlantic salmon over saffron risotto with blistered asparagus and citrus butter.', image: '🐟' },
    { id: 6, name: 'Warm Belgian Chocolate Lava Cake', category: 'Desserts', price: 11, veg: true, tag: 'Popular', desc: 'Molten dark chocolate center served with Madagascar vanilla bean gelato.', image: '🍫' },
    { id: 7, name: 'Cardamom Rose Panna Cotta', category: 'Desserts', price: 10, veg: true, tag: 'Signature', desc: 'Silky infused cream topped with crushed pistachios and edible rose petals.', image: '🍮' },
    { id: 8, name: 'Smoked Rosemary Citrus Spritz', category: 'Drinks', price: 9, veg: true, tag: 'Zero-Proof', desc: 'Blood orange reduction, tonic, fresh lime, and torched rosemary sprig.', image: '🍹' }
  ]);

  // App State Signals
  reservations = signal<Reservation[]>([]);
  cart = signal<CartItem[]>([]);
  selectedCategory = signal<string>('All');
  vegOnly = signal<boolean>(false);
  isCartOpen = signal<boolean>(false);
  toastMessage = signal<string | null>(null);

  readonly categories = ['All', 'Starters', 'Mains', 'Desserts', 'Drinks'];

  // Reservation Form Model
  bookingForm: ReservationPayload = {
    name: '',
    phone: '',
    date: new Date().toISOString().split('T')[0],
    time: '19:30',
    guests: 2,
    notes: ''
  };

  // Computed Signals
  filteredMenu = computed(() => {
    const cat = this.selectedCategory();
    const veg = this.vegOnly();
    return this.menu().filter(item => {
      const matchesCat = cat === 'All' || item.category === cat;
      const matchesVeg = !veg || item.veg;
      return matchesCat && matchesVeg;
    });
  });

  cartCount = computed(() =>
    this.cart().reduce((sum, item) => sum + item.qty, 0)
  );

  cartTotal = computed(() =>
    this.cart().reduce((sum, item) => sum + item.price * item.qty, 0)
  );

  ngOnInit(): void {
    const saved = localStorage.getItem(this.STORAGE_KEY);
    if (saved) {
      this.reservations.set(JSON.parse(saved));
    } else {
      const defaultBooking: Reservation[] = [
        {
          id: 'res_101',
          name: 'Aarav Mehta',
          phone: '+91 98765 43210',
          date: '2026-12-05',
          time: '19:30',
          guests: 4,
          notes: 'Window table please'
        }
      ];
      this.reservations.set(defaultBooking);
      this.saveReservations(defaultBooking);
    }
  }

  setCategory(category: string): void {
    this.selectedCategory.set(category);
  }

  toggleVegOnly(): void {
    this.vegOnly.update(v => !v);
  }

  addToCart(item: MenuItem): void {
    this.cart.update(items => {
      const existing = items.find(i => i.id === item.id);
      if (existing) {
        return items.map(i => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...items, { ...item, qty: 1 }];
    });
    this.showToast(`Added "${item.name}" to your order`);
  }

  updateQty(id: number, delta: number): void {
    this.cart.update(items =>
      items
        .map(i => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter(i => i.qty > 0)
    );
  }

  submitOrder(): void {
    if (this.cart().length === 0) return;
    const orderCode = String(Date.now()).slice(-4);
    this.cart.set([]);
    this.isCartOpen.set(false);
    this.showToast(`Order #${orderCode} confirmed! Preparing your dishes.`);
  }

  submitReservation(): void {
    if (!this.bookingForm.name.trim() || !this.bookingForm.phone.trim()) return;

    const newBooking: Reservation = {
      id: 'res_' + Date.now(),
      name: this.bookingForm.name.trim(),
      phone: this.bookingForm.phone.trim(),
      date: this.bookingForm.date,
      time: this.bookingForm.time,
      guests: Number(this.bookingForm.guests),
      notes: this.bookingForm.notes.trim()
    };

    const updated = [newBooking, ...this.reservations()];
    this.reservations.set(updated);
    this.saveReservations(updated);

    this.bookingForm = {
      name: '',
      phone: '',
      date: new Date().toISOString().split('T')[0],
      time: '19:30',
      guests: 2,
      notes: ''
    };
    this.showToast(`Table reserved for ${newBooking.name} (${newBooking.guests} guests)`);
  }

  cancelReservation(id: string): void {
    const updated = this.reservations().filter(r => r.id !== id);
    this.reservations.set(updated);
    this.saveReservations(updated);
    this.showToast('Reservation cancelled');
  }

  private saveReservations(list: Reservation[]): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(list));
  }

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 2800);
  }
}