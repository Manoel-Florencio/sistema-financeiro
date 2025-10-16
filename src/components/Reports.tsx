import { useEffect, useState } from 'react';
import { supabase, Transaction, Category } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { FileText, Download, TrendingUp, TrendingDown } from 'lucide-react';

export default function Reports() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reportType, setReportType] = useState<'dre' | 'category' | 'full'>('full');

  useEffect(() => {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    setStartDate(firstDay.toISOString().split('T')[0]);
    setEndDate(lastDay.toISOString().split('T')[0]);

    loadData();
  }, [user]);

  useEffect(() => {
    if (startDate && endDate) {
      loadData();
    }
  }, [startDate, endDate]);

  const loadData = async () => {
    if (!user || !startDate || !endDate) return;

    const { data: transData } = await supabase
      .from('transactions')
      .select('*')
      .gte('due_date', startDate)
      .lte('due_date', endDate)
      .order('due_date', { ascending: false });

    const { data: catData } = await supabase
      .from('categories')
      .select('*');

    setTransactions(transData || []);
    setCategories(catData || []);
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

  const getLucroLiquido = () => {
    return getTotalReceitas() - getTotalDespesas();
  };

  const getReceitasByCategory = () => {
    return categories
      .filter((c) => c.type === 'receita')
      .map((cat) => {
        const total = transactions
          .filter((t) => t.category_id === cat.id && t.status === 'pago')
          .reduce((acc, t) => acc + Number(t.amount), 0);
        return { ...cat, total };
      })
      .filter((c) => c.total > 0)
      .sort((a, b) => b.total - a.total);
  };

  const getDespesasByCategory = () => {
    return categories
      .filter((c) => c.type === 'despesa')
      .map((cat) => {
        const total = transactions
          .filter((t) => t.category_id === cat.id && t.status === 'pago')
          .reduce((acc, t) => acc + Number(t.amount), 0);
        const percentage = getTotalDespesas() > 0 ? (total / getTotalDespesas()) * 100 : 0;
        return { ...cat, total, percentage };
      })
      .filter((c) => c.total > 0)
      .sort((a, b) => b.total - a.total);
  };

  const handleExport = () => {
    let content = `Relatório Financeiro\nPeríodo: ${new Date(startDate).toLocaleDateString('pt-BR')} a ${new Date(endDate).toLocaleDateString('pt-BR')}\n\n`;

    content += `=== RESUMO ===\n`;
    content += `Receitas Totais: ${formatCurrency(getTotalReceitas())}\n`;
    content += `Despesas Totais: ${formatCurrency(getTotalDespesas())}\n`;
    content += `Lucro Líquido: ${formatCurrency(getLucroLiquido())}\n\n`;

    content += `=== RECEITAS POR CATEGORIA ===\n`;
    getReceitasByCategory().forEach((cat) => {
      content += `${cat.name}: ${formatCurrency(cat.total)}\n`;
    });

    content += `\n=== DESPESAS POR CATEGORIA ===\n`;
    getDespesasByCategory().forEach((cat) => {
      content += `${cat.name}: ${formatCurrency(cat.total)} (${cat.percentage.toFixed(1)}%)\n`;
    });

    content += `\n=== TRANSAÇÕES ===\n`;
    transactions.forEach((t) => {
      const cat = categories.find((c) => c.id === t.category_id);
      content += `${new Date(t.due_date).toLocaleDateString('pt-BR')} | ${t.type.toUpperCase()} | ${t.description} | ${formatCurrency(Number(t.amount))} | ${cat?.name || '-'} | ${t.status}\n`;
    });

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio-financeiro-${startDate}-${endDate}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Relatórios Financeiros</h2>
          <p className="text-slate-600 mt-1">Análise detalhada das suas finanças</p>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
        >
          <Download className="w-5 h-5" />
          Exportar
        </button>
      </div>

      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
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

          <div>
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

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Tipo de Relatório
            </label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as typeof reportType)}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="full">Completo</option>
              <option value="dre">DRE</option>
              <option value="category">Por Categoria</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
            <p className="text-sm font-medium text-slate-700">Receitas Totais</p>
          </div>
          <p className="text-2xl font-bold text-green-600">{formatCurrency(getTotalReceitas())}</p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-red-50 rounded-lg flex items-center justify-center">
              <TrendingDown className="w-5 h-5 text-red-600" />
            </div>
            <p className="text-sm font-medium text-slate-700">Despesas Totais</p>
          </div>
          <p className="text-2xl font-bold text-red-600">{formatCurrency(getTotalDespesas())}</p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            <p className="text-sm font-medium text-slate-700">Lucro Líquido</p>
          </div>
          <p className={`text-2xl font-bold ${getLucroLiquido() >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
            {formatCurrency(getLucroLiquido())}
          </p>
        </div>
      </div>

      {(reportType === 'full' || reportType === 'dre') && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200">
          <div className="p-6 border-b border-slate-200">
            <h3 className="text-lg font-semibold text-slate-900">
              Demonstrativo de Resultados (DRE)
            </h3>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <span className="font-semibold text-slate-900">Receita Bruta</span>
                <span className="font-semibold text-green-600">
                  {formatCurrency(getTotalReceitas())}
                </span>
              </div>

              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <span className="font-semibold text-slate-900">(-) Despesas Totais</span>
                <span className="font-semibold text-red-600">
                  ({formatCurrency(getTotalDespesas())})
                </span>
              </div>

              <div className="flex items-center justify-between pt-3 bg-slate-50 p-4 rounded-lg">
                <span className="font-bold text-slate-900 text-lg">Resultado Líquido</span>
                <span className={`font-bold text-lg ${getLucroLiquido() >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                  {formatCurrency(getLucroLiquido())}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {(reportType === 'full' || reportType === 'category') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200">
            <div className="p-6 border-b border-slate-200">
              <h3 className="text-lg font-semibold text-slate-900">Receitas por Categoria</h3>
            </div>
            <div className="p-6">
              {getReceitasByCategory().length > 0 ? (
                <div className="space-y-4">
                  {getReceitasByCategory().map((cat) => (
                    <div key={cat.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="text-sm text-slate-700">{cat.name}</span>
                      </div>
                      <span className="text-sm font-semibold text-green-600">
                        {formatCurrency(cat.total)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 text-sm text-center py-4">
                  Nenhuma receita no período
                </p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200">
            <div className="p-6 border-b border-slate-200">
              <h3 className="text-lg font-semibold text-slate-900">Despesas por Categoria</h3>
            </div>
            <div className="p-6">
              {getDespesasByCategory().length > 0 ? (
                <div className="space-y-4">
                  {getDespesasByCategory().map((cat) => (
                    <div key={cat.id}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span className="text-sm text-slate-700">{cat.name}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-semibold text-red-600">
                            {formatCurrency(cat.total)}
                          </span>
                          <span className="text-xs text-slate-500 ml-2">
                            ({cat.percentage.toFixed(1)}%)
                          </span>
                        </div>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2">
                        <div
                          className="h-2 rounded-full transition-all"
                          style={{
                            width: `${cat.percentage}%`,
                            backgroundColor: cat.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 text-sm text-center py-4">
                  Nenhuma despesa no período
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {reportType === 'full' && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200">
          <div className="p-6 border-b border-slate-200">
            <h3 className="text-lg font-semibold text-slate-900">Todas as Transações</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Data</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Tipo</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Descrição</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Categoria</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-700 uppercase">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {transactions.map((transaction) => {
                  const category = categories.find((c) => c.id === transaction.category_id);
                  return (
                    <tr key={transaction.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {new Date(transaction.due_date).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            transaction.type === 'receita'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {transaction.type === 'receita' ? 'Receita' : 'Despesa'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-900">
                        {transaction.description}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-700">
                        {category?.name || '-'}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {transaction.status}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span
                          className={`text-sm font-semibold ${
                            transaction.type === 'receita' ? 'text-green-600' : 'text-red-600'
                          }`}
                        >
                          {transaction.type === 'receita' ? '+' : '-'}
                          {formatCurrency(Number(transaction.amount))}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {transactions.length === 0 && (
              <div className="text-center py-12">
                <p className="text-slate-500">Nenhuma transação no período selecionado</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
