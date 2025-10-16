/*
  # Sistema Financeiro Empresarial - Schema Completo

  ## Resumo
  Este migration cria toda a estrutura do banco de dados para o Sistema Financeiro Empresarial,
  incluindo tabelas para categorias, clientes, fornecedores, transações financeiras e configurações.

  ## 1. Novas Tabelas

  ### `categories`
  - `id` (uuid, primary key)
  - `name` (text) - Nome da categoria
  - `type` (text) - Tipo: 'receita' ou 'despesa'
  - `color` (text) - Cor identificadora
  - `icon` (text) - Ícone identificador
  - `user_id` (uuid) - Referência ao usuário
  - `created_at` (timestamptz)

  ### `clients`
  - `id` (uuid, primary key)
  - `name` (text) - Nome/Razão Social
  - `document` (text) - CPF/CNPJ
  - `email` (text)
  - `phone` (text)
  - `address` (text)
  - `user_id` (uuid)
  - `created_at` (timestamptz)

  ### `suppliers`
  - `id` (uuid, primary key)
  - `name` (text) - Nome/Razão Social
  - `document` (text) - CPF/CNPJ
  - `email` (text)
  - `phone` (text)
  - `address` (text)
  - `user_id` (uuid)
  - `created_at` (timestamptz)

  ### `transactions`
  - `id` (uuid, primary key)
  - `type` (text) - 'receita' ou 'despesa'
  - `description` (text)
  - `amount` (decimal)
  - `due_date` (date)
  - `payment_date` (date, nullable)
  - `status` (text) - 'pendente', 'pago', 'atrasado'
  - `payment_method` (text) - PIX, Cartão, Boleto, Transferência
  - `category_id` (uuid)
  - `client_id` (uuid, nullable)
  - `supplier_id` (uuid, nullable)
  - `user_id` (uuid)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `company_settings`
  - `id` (uuid, primary key)
  - `user_id` (uuid, unique)
  - `company_name` (text)
  - `document` (text) - CNPJ
  - `logo_url` (text, nullable)
  - `currency` (text) - Padrão 'BRL'
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ## 2. Segurança
  - RLS habilitado em todas as tabelas
  - Políticas para SELECT, INSERT, UPDATE, DELETE
  - Acesso restrito por usuário autenticado
  - Verificação de propriedade em todas as operações

  ## 3. Índices
  - Índices em user_id para performance
  - Índices em datas para consultas de período
  - Índices em status para filtros

  ## 4. Observações Importantes
  - Todos os registros são isolados por usuário (user_id)
  - Transações podem ser vinculadas a clientes OU fornecedores
  - Status são automaticamente gerenciados
  - Timestamps automáticos em criação e atualização
*/

-- Criar tabela de categorias
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('receita', 'despesa')),
  color text DEFAULT '#3B82F6',
  icon text DEFAULT 'folder',
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Criar tabela de clientes
CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  document text,
  email text,
  phone text,
  address text,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Criar tabela de fornecedores
CREATE TABLE IF NOT EXISTS suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  document text,
  email text,
  phone text,
  address text,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Criar tabela de transações
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('receita', 'despesa')),
  description text NOT NULL,
  amount decimal(15,2) NOT NULL,
  due_date date NOT NULL,
  payment_date date,
  status text DEFAULT 'pendente' CHECK (status IN ('pendente', 'pago', 'atrasado')),
  payment_method text CHECK (payment_method IN ('PIX', 'Cartão', 'Boleto', 'Transferência', 'Dinheiro')),
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
  supplier_id uuid REFERENCES suppliers(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar tabela de configurações da empresa
CREATE TABLE IF NOT EXISTS company_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  company_name text NOT NULL,
  document text,
  logo_url text,
  currency text DEFAULT 'BRL',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_categories_user_id ON categories(user_id);
CREATE INDEX IF NOT EXISTS idx_clients_user_id ON clients(user_id);
CREATE INDEX IF NOT EXISTS idx_suppliers_user_id ON suppliers(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_due_date ON transactions(due_date);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);

-- Habilitar RLS
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_settings ENABLE ROW LEVEL SECURITY;

-- Políticas para categories
CREATE POLICY "Users can view own categories"
  ON categories FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own categories"
  ON categories FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own categories"
  ON categories FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own categories"
  ON categories FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Políticas para clients
CREATE POLICY "Users can view own clients"
  ON clients FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own clients"
  ON clients FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own clients"
  ON clients FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own clients"
  ON clients FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Políticas para suppliers
CREATE POLICY "Users can view own suppliers"
  ON suppliers FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own suppliers"
  ON suppliers FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own suppliers"
  ON suppliers FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own suppliers"
  ON suppliers FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Políticas para transactions
CREATE POLICY "Users can view own transactions"
  ON transactions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own transactions"
  ON transactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own transactions"
  ON transactions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own transactions"
  ON transactions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Políticas para company_settings
CREATE POLICY "Users can view own company settings"
  ON company_settings FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own company settings"
  ON company_settings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own company settings"
  ON company_settings FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own company settings"
  ON company_settings FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para atualizar updated_at
CREATE TRIGGER update_transactions_updated_at
  BEFORE UPDATE ON transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_company_settings_updated_at
  BEFORE UPDATE ON company_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();