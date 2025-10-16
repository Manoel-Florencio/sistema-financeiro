import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Transaction = {
  id: string;
  type: 'receita' | 'despesa';
  description: string;
  amount: number;
  due_date: string;
  payment_date?: string;
  status: 'pendente' | 'pago' | 'atrasado';
  payment_method?: 'PIX' | 'Cartão' | 'Boleto' | 'Transferência' | 'Dinheiro';
  category_id?: string;
  client_id?: string;
  supplier_id?: string;
  user_id: string;
  created_at: string;
  updated_at: string;
};

export type Category = {
  id: string;
  name: string;
  type: 'receita' | 'despesa';
  color: string;
  icon: string;
  user_id: string;
  created_at: string;
};

export type Client = {
  id: string;
  name: string;
  document?: string;
  email?: string;
  phone?: string;
  address?: string;
  user_id: string;
  created_at: string;
};

export type Supplier = {
  id: string;
  name: string;
  document?: string;
  email?: string;
  phone?: string;
  address?: string;
  user_id: string;
  created_at: string;
};

export type CompanySettings = {
  id: string;
  user_id: string;
  company_name: string;
  document?: string;
  logo_url?: string;
  currency: string;
  created_at: string;
  updated_at: string;
};
