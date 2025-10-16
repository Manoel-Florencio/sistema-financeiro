import { useEffect, useState } from 'react';
import { supabase, Transaction, Category } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Wallet,
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;

    const { data: transData } = await supabase
      .from('transactions')
      .select('*')
      .order('due_date', { ascending: false });

    const { data: catData } = await supabase
      .from('categories')
      .select('*');

    setTransactions(transData || []);
    setCategories(catData || []);
    setLoading(false);
  };

  const getCurrentMonth = () => {
    const now = new Date();
    return transactions.filter((t) => {
      const date = new Date(t.due_date);
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    });
  };

  const currentMonthTransactions = getCurrentMonth();

  const totalReceitas = currentMonthTransactions
    .filter((t) => t.type === 'receita' && t.status === 'pago')
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const totalDespesas = currentMonthTransactions
    .filter((t) => t.type === 'despesa' && t.status === 'pago')
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const lucroLiquido = totalReceitas - totalDespesas;

  const pendingReceivables = transactions.filter(
    (t) => t.type === 'receita' && t.status === 'pendente'
  ).length;

  const overduePayables = transactions.filter(
    (t) => t.type === 'despesa' && t.status === 'atrasado'
  ).length;

  const expensesByCategory = categories
    .filter((c) => c.type === 'despesa')
    .map((cat) => {
      const total = currentMonthTransactions
        .filter((t) => t.category_id === cat.id && t.status === 'pago')
        .reduce((acc, t) => acc + Number(t.amount), 0);
      return { name: cat.name, value: total, color: cat.color };
    })
    .filter((c) => c.value > 0)
    .sort((a, b) => b.value - a.value);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-slate-600">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Dashboard</h2>
        <p className="text-slate-600 mt-1">Visão geral da saúde financeira da empresa</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
              <Wallet className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <p className="text-sm text-slate-600 mb-1">Saldo do Mês</p>
          <p className="text-2xl font-bold text-slate-900">{formatCurrency(lucroLiquido)}</p>
          <p className={`text-sm mt-2 ${lucroLiquido >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {lucroLiquido >= 0 ? 'Positivo' : 'Negativo'}
          </p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
          </div>
          <p className="text-sm text-slate-600 mb-1">Receitas do Mês</p>
          <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalReceitas)}</p>
          <p className="text-sm text-green-600 mt-2 flex items-center gap-1">
            <ArrowUpRight className="w-4 h-4" />
            {pendingReceivables} pendentes
          </p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-red-50 rounded-lg flex items-center justify-center">
              <TrendingDown className="w-6 h-6 text-red-600" />
            </div>
          </div>
          <p className="text-sm text-slate-600 mb-1">Despesas do Mês</p>
          <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalDespesas)}</p>
          <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
            <ArrowDownRight className="w-4 h-4" />
            {overduePayables} atrasadas
          </p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-slate-50 rounded-lg flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-slate-600" />
            </div>
          </div>
          <p className="text-sm text-slate-600 mb-1">Lucro Líquido</p>
          <p className={`text-2xl font-bold ${lucroLiquido >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {formatCurrency(lucroLiquido)}
          </p>
          <p className="text-sm text-slate-600 mt-2">Mês atual</p>
        </div>
      </div>

      {(pendingReceivables > 0 || overduePayables > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pendingReceivables > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-amber-900">Atenção</h3>
                  <p className="text-sm text-amber-800 mt-1">
                    Você tem {pendingReceivables} conta(s) a receber pendente(s).
                  </p>
                </div>
              </div>
            </div>
          )}

          {overduePayables > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-red-900">Alerta</h3>
                  <p className="text-sm text-red-800 mt-1">
                    Você tem {overduePayables} conta(s) a pagar atrasada(s).
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">
            Despesas por Categoria
          </h3>
          {expensesByCategory.length > 0 ? (
            <div className="space-y-3">
              {expensesByCategory.slice(0, 5).map((cat, index) => {
                const percentage = (cat.value / totalDespesas) * 100;
                return (
                  <div key={index}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-slate-700">{cat.name}</span>
                      <span className="text-sm text-slate-600">{formatCurrency(cat.value)}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div
                        className="h-2 rounded-full transition-all"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: cat.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-slate-500 text-sm">Nenhuma despesa registrada este mês</p>
          )}
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">
            Transações Recentes
          </h3>
          {transactions.length > 0 ? (
            <div className="space-y-3">
              {transactions.slice(0, 5).map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        transaction.type === 'receita' ? 'bg-green-50' : 'bg-red-50'
                      }`}
                    >
                      {transaction.type === 'receita' ? (
                        <ArrowUpRight className="w-5 h-5 text-green-600" />
                      ) : (
                        <ArrowDownRight className="w-5 h-5 text-red-600" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {transaction.description}
                      </p>
                      <p className="text-xs text-slate-500">
                        {new Date(transaction.due_date).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                  </div>
                  <p
                    className={`text-sm font-semibold ${
                      transaction.type === 'receita' ? 'text-green-600' : 'text-red-600'
                    }`}
                  >
                    {transaction.type === 'receita' ? '+' : '-'}
                    {formatCurrency(Number(transaction.amount))}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 text-sm">Nenhuma transação registrada</p>
          )}
        </div>
      </div>
    </div>
  );
}
