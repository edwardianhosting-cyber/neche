export type Food = {
  id: string | number;
  name: string;
  description: string;
  price: number;
  category: string;
  tag?: string;
  image: string;
  popular?: boolean;
  available?: boolean;
};

export type CartLine = { food: Food; qty: number };

export type OutletOption = { id: string; name: string; address: string; phone?: string; hours?: string; status?: string };
