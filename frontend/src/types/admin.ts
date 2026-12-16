export type Order = {
  id: string;
  customer: string;
  items: string;
  total: number;
  status: string;
  channel: string;
  time: string;
  outlet: string;
  date?: string;
  tracking_code?: string;
  rider_id?: string | null;
  rider_name?: string;
  email?: string;
  payment_status?: string;
  payment_method?: string;
  phone?: string;
  address?: string;
  fulfilment?: string;
  notes?: string;
  item_count?: number;
  subtotal?: number;
  delivery_fee?: number;
  discount?: number;
};

export type MenuItem = {
  id?: string;
  name: string;
  category: string;
  price: number;
  description: string;
  tag?: string;
  image_url?: string;
  available?: boolean;
};
