import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState } from 'react';
import { Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

type Entry = {
  id: string;
  amount: number;
  category: string;
  date: string; 
  note?: string;
};

type StoredData = {
  expenses: Entry[];
  incomes: Entry[];
};

const STORAGE_KEY = '@budget_data';
const INCOME_COLOR = '#15803d';
const EXPENSE_COLOR = '#b91c1c';
const formatDate = (value: Date) => value.toISOString().slice(0, 10);

export default function HomeScreen() {
  const [expenses, setExpenses] = useState<Entry[]>([]);
  const [incomes, setIncomes] = useState<Entry[]>([]);

  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('');
  const [expenseNote, setExpenseNote] = useState('');

  const [incomeAmount, setIncomeAmount] = useState('');
  const [incomeCategory, setIncomeCategory] = useState('');
  const [incomeNote, setIncomeNote] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [loadingStorage, setLoadingStorage] = useState(true);
  //Storing income & expenses locally, loading below
  useEffect(() => {
    const load = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as StoredData | Entry[];
          if (Array.isArray(parsed)) {
            const sortedExpenses = [...parsed].sort(
              (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
            );
            setExpenses(sortedExpenses);
          } else {
            const sortedExpenses = [...(parsed.expenses || [])].sort(
              (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
            );
            const sortedIncomes = [...(parsed.incomes || [])].sort(
              (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
            );
            setExpenses(sortedExpenses);
            setIncomes(sortedIncomes);
          }
        }
      } catch (e) {
        setError('Failed to load saved data.');
      } finally {
        setLoadingStorage(false);
      }
    };

    load();
  }, []);
  // Saving income & expenses
  useEffect(() => {
    if (loadingStorage) return;

    const persist = async () => {
      try {
        const payload: StoredData = { expenses, incomes };
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch (e) {
        setError('Failed to save data.');
      }
    };

    void persist();
  }, [expenses, incomes, loadingStorage]);

  const totalExpenses = useMemo(
    () => expenses.reduce((sum, item) => sum + item.amount, 0),
    [expenses]
  );

  const totalIncome = useMemo(
    () => incomes.reduce((sum, item) => sum + item.amount, 0),
    [incomes]
  );

  const net = totalIncome - totalExpenses;
  const budgetStatus = net >= 0 ? 'Above budget' : 'Below budget';
  const netColor = net >= 0 ? INCOME_COLOR : EXPENSE_COLOR;
  // Clearing Income & Expenses
  const clearAll = async () => {
    try {
      setExpenses([]);
      setIncomes([]);
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      setError('Failed to clear data.');
    }
  };
  // Adding expenses
  const addExpense = () => {
    setError(null);
    const amount = parseFloat(expenseAmount);
    if (Number.isNaN(amount) || amount <= 0) {
      setError('Enter an expense amount > 0.');
      return;
    }
    const category = expenseCategory.trim();
    if (!category) {
      setError('Expense category is required.');
      return;
    }
    const entry: Entry = {
      id: `${Date.now()}-exp`,
      amount: Math.round(amount * 100) / 100,
      category,
      date: formatDate(new Date()),
      note: expenseNote.trim() || undefined,
    };
    setExpenses((current) => [entry, ...current]);
    setExpenseAmount('');
    setExpenseNote('');
  };
  // Adding income 
  const addIncome = () => {
    setError(null);
    const amount = parseFloat(incomeAmount);
    if (Number.isNaN(amount) || amount <= 0) {
      setError('Enter an income amount > 0.');
      return;
    }
    const category = incomeCategory.trim();
    if (!category) {
      setError('Income category is required.');
      return;
    }
    const entry: Entry = {
      id: `${Date.now()}-inc`,
      amount: Math.round(amount * 100) / 100,
      category,
      date: formatDate(new Date()),
      note: incomeNote.trim() || undefined,
    };
    setIncomes((current) => [entry, ...current]);
    setIncomeAmount('');
    setIncomeNote('');
  };
  // Main layout of page
  return ( 
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
        <Text style={styles.title}>BudgetGo</Text>
        <Text style={styles.subtitle}>Budget tracker</Text>

        <View style={styles.summaryBox}>
          <Text style={[styles.summaryText, { color: INCOME_COLOR }]}>
            Income: ${totalIncome.toFixed(2)}
          </Text>
          <Text style={[styles.summaryText, { color: EXPENSE_COLOR }]}>
            Expenses: ${totalExpenses.toFixed(2)}
          </Text>
          <Text style={[styles.summaryText, { color: netColor }]}>
            Net: ${net.toFixed(2)} ({budgetStatus})
          </Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.formTitle}>Add Expense</Text>
          <TextInput
            value={expenseAmount}
            onChangeText={setExpenseAmount}
            placeholder="$0.00"
            keyboardType="decimal-pad"
            style={styles.input}
          />
          <TextInput
            value={expenseCategory}
            onChangeText={setExpenseCategory}
            placeholder="Category (Rent, food, insurance, etc.)"
            style={styles.input}
          />
          <TextInput
            value={expenseNote}
            onChangeText={setExpenseNote}
            placeholder="Note (optional)"
            style={[styles.input, styles.noteInput]}
            multiline
          />
          <Button title="Add Expense" onPress={addExpense} />
        </View>

        <View style={styles.form}>
          <Text style={styles.formTitle}>Add Income</Text>
          <TextInput
            value={incomeAmount}
            onChangeText={setIncomeAmount}
            placeholder="$0.67"
            keyboardType="decimal-pad"
            style={styles.input}
          />
          <TextInput
            value={incomeCategory}
            onChangeText={setIncomeCategory}
            placeholder="Category (Job, babysitting, chores, etc.)"
            style={styles.input}
          />
          <TextInput
            value={incomeNote}
            onChangeText={setIncomeNote}
            placeholder="Note (optional)"
            style={[styles.input, styles.noteInput]}
            multiline
          />
          <Button title="Add Income" onPress={addIncome} />
        </View>

        <Button title="Clear budget" color="#b91c1c" onPress={clearAll} />

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {/* Income Entries */}
        <Text style={styles.sectionTitle}>Income Entries</Text>
        {incomes.length === 0 ? (
          <Text style={styles.muted}>{loadingStorage ? 'Loading...' : 'No income yet.'}</Text>
        ) : (
          <View style={styles.list}>
            {incomes.map((item) => (
              <View key={item.id} style={styles.item}>
                <Text style={[styles.itemMain, { color: INCOME_COLOR }]}>
                  ${item.amount.toFixed(2)} - {item.category}
                </Text>
                <Text style={[styles.itemMeta, { color: INCOME_COLOR }]}>{item.date}</Text>
                {item.note ? <Text style={[styles.itemNote, { color: INCOME_COLOR }]}>{item.note}</Text> : null}
              </View>
            ))}
          </View>
        )}
        {/* Expense Entries */}
        <Text style={styles.sectionTitle}>Expense Entries</Text>
        {expenses.length === 0 ? (
          <Text style={styles.muted}>{loadingStorage ? 'Loading...' : 'No expenses yet.'}</Text>
        ) : (
          <View style={styles.list}>
            {expenses.map((item) => (
              <View key={item.id} style={styles.item}>
                <Text style={[styles.itemMain, { color: EXPENSE_COLOR }]}>
                  ${item.amount.toFixed(2)} - {item.category}
                </Text>
                <Text style={[styles.itemMeta, { color: EXPENSE_COLOR }]}>{item.date}</Text>
                {item.note ? <Text style={[styles.itemNote, { color: EXPENSE_COLOR }]}>{item.note}</Text> : null}
              </View>
            ))}
          </View>
        )}
        </View>
      </ScrollView>
    </View>
  );
}
// Styling
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#ffffffff',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 700,
    gap: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#000',
  },
  subtitle: {
    color: '#000',
  },
  summaryBox: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 10,
    backgroundColor: '#f8fafc',
    gap: 4,
  },
  summaryText: {
    color: '#000',
    fontWeight: '700',
  },
  form: {
    gap: 8,
  },
  formTitle: {
    fontWeight: '700',
    color: '#000',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    color: '#4e4e4eff',
    backgroundColor: '#f9fafb',
  },
  noteInput: {
    minHeight: 60,
  },
  error: {
    color: '#b91c1c',
    fontWeight: '600',
  },
  sectionTitle: {
    marginTop: 8,
    fontWeight: '700',
    color: '#000',
  },
  muted: {
    color: '#000',
  },
  list: {
    width: '100%',
  },
  item: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  itemMain: {
    fontWeight: '700',
    color: '#000',
  },
  itemMeta: {
    color: '#000',
  },
  itemNote: {
    color: '#000000ff',
  },
});
