import { useEffect, useState } from 'react';
import { supabase, Transaction } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { ArrowUpRight, ArrowDownRight, Calendar } from 'lucide-react';

export default function CashFlow() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly'>('monthly');

  useEffect(() => {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    setStartDate(firstDay.toISOString().split('T')[0]);
    setEndDate(lastDay.toISOString().split('T')[0]);

    loadTransactions();
  }, [user]);

  useEffect(() => {
    if (startDate && endDate) {
      loadTransactions();
    }
  }, [startDate, endDate]);

  const loadTransactions = async () => {
    if (!user || !startDate || !endDate) return;

    const { data } = await supabase
      .from('transactions')
      .select('*')
      .gte('due_date', startDate)
      .lte('due_date', endDate)
      .order('due_date', { ascending: true });

    setTransactions(data || []);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const getTotalReceitas = () => {
    return transactions
      .filter((t) => t.type === 'receita' && t.status === 'pago')
      .reduce((acc, t) => acc + Number(t.amount), 0);
  };

  const getTotalDespesas = () => {
    return transactions
      .filter((t) => t.type === 'despesa' && t.status === 'pago')
      .reduce((acc, t) => acc + Number(t.amount), 0);
  };

  const getSaldoFinal = () => {
    return getTotalReceitas() - getTotalDespesas();
  };

  const getPendingReceitas = () => {
    return transactions
      .filter((t) => t.type === 'receita' && t.status === 'pendente')
      .reduce((acc, t) => acc + Number(t.amount), 0);
  };

  const getPendingDespesas = () => {
    return transactions
      .filter((t) => t.type === 'despesa' && t.status === 'pendente')
      .reduce((acc, t) => acc + Number(t.amount), 0);
  };

  const getProjecao = () => {
    return getSaldoFinal() + getPendingReceitas() - getPendingDespesas();
  };

  const groupedTransactions = transactions.reduce((acc, transaction) => {
    const date = transaction.due_date;
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(transaction);
    return acc;
  }, {} as Record<string, Transaction[]>);

  const sortedDates = Object.keys(groupedTransactions).sort(
    (a, b) => new Date(b).getTime() - new Date(a).getTime()
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Fluxo de Caixa</h2>
        <p className="text-slate-600 mt-1">Acompanhe suas movimentações financeiras</p>
      </div>

      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
        <div className="flex flex-col md:flex-row gap-4 items-end">
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Data Inicial
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Data Final
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('daily')}
              className={`px-4 py-2.5 rounded-lg font-medium transition-colors ${
                viewMode === 'daily'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Diário
            </button>
            <button
              onClick={() => setViewMode('monthly')}
              className={`px-4 py-2.5 rounded-lg font-medium transition-colors ${
                viewMode === 'monthly'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Mensal
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
              <ArrowUpRight className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-green-700 font-medium">Receitas</p>
              <p className="text-xs text-green-600">Realizadas</p>
            </div>
          </div>
          <p className="text-2xl font-bold text-green-700">
            {formatCurrency(getTotalReceitas())}
          </p>
          <p className="text-sm text-green-600 mt-2">
            + {formatCurrency(getPendingReceitas())} pendente
          </p>
        </div>

        <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-6 border border-red-200">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
              <ArrowDownRight className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-red-700 font-medium">Despesas</p>
              <p className="text-xs text-red-600">Realizadas</p>
            </div>
          </div>
          <p className="text-2xl font-bold text-red-700">
            {formatCurrency(getTotalDespesas())}
          </p>
          <p className="text-sm text-red-600 mt-2">
            + {formatCurrency(getPendingDespesas())} pendente
          </p>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
              <Calendar className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-blue-700 font-medium">Saldo</p>
              <p className="text-xs text-blue-600">Período</p>
            </div>
          </div>
          <p className={`text-2xl font-bold ${getSaldoFinal() >= 0 ? 'text-blue-700' : 'text-red-700'}`}>
            {formatCurrency(getSaldoFinal())}
          </p>
          <p className="text-sm text-blue-600 mt-2">
            Projeção: {formatCurrency(getProjecao())}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="p-6 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900">Movimentações</h3>
        </div>
        <div className="p-6">
          {sortedDates.length > 0 ? (
            <div className="space-y-6">
              {sortedDates.map((date) => {
                const dayTransactions = groupedTransactions[date];
                const dayReceitas = dayTransactions
                  .filter((t) => t.type === 'receita')
                  .reduce((acc, t) => acc + Number(t.amount), 0);
                const dayDespesas = dayTransactions
                  .filter((t) => t.type === 'despesa')
                  .reduce((acc, t) => acc + Number(t.amount), 0);
                const daySaldo = dayReceitas - dayDespesas;

                return (
                  <div key={date} className="border-l-4 border-blue-500 pl-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className="font-semibold text-slate-900">
                          {new Date(date + 'T00:00:00').toLocaleDateString('pt-BR', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </h4>
                        <p className="text-sm text-slate-600">
                          {dayTransactions.length} transaç{dayTransactions.length === 1 ? 'ão' : 'ões'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`text-lg font-bold ${daySaldo >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(daySaldo)}
                        </p>
                        <p className="text-xs text-slate-600">saldo do dia</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {dayTransactions.map((transaction) => (
                        <div
                          key={transaction.id}
                          className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                transaction.type === 'receita'
                                  ? 'bg-green-100'
                                  : 'bg-red-100'
                              }`}
                            >
                              {transaction.type === 'receita' ? (
                                <ArrowUpRight className="w-4 h-4 text-green-600" />
                              ) : (
                                <ArrowDownRight className="w-4 h-4 text-red-600" />
                              )}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-900">
                                {transaction.description}
                              </p>
                              <p className="text-xs text-slate-600">
                                {transaction.payment_method} • {transaction.status}
                              </p>
                            </div>
                          </div>
                          <p
                            className={`text-sm font-semibold ${
                              transaction.type === 'receita'
                                ? 'text-green-600'
                                : 'text-red-600'
                            }`}
                          >
                            {transaction.type === 'receita' ? '+' : '-'}
                            {formatCurrency(Number(transaction.amount))}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-slate-500 text-sm text-center py-8">
              Nenhuma movimentação encontrada no período selecionado
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
